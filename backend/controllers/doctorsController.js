import bcrypt from "bcryptjs";
import pool from "../db.js";
import { uploadDoctorPhoto, deleteDoctorPhoto } from "../utils/photoStorage.js";
import { MAX_DAYS_AHEAD, isRealDate, dayNameOf, daysBetween, getClinicNow } from "../utils/clinicTime.js";

// Query dasar: dokter + spesialisasi + bidang + jadwal praktik yang masih berlaku.
// Nomor telepon dan email hanya disertakan untuk admin.
function baseSelect(isAdmin) {
  return `
    SELECT d.id, d.full_name, d.photo_url, d.experience_years,
           d.education, d.about, d.consultation_fee::float8 AS consultation_fee,
           d.is_active, d.specialization_id, s.name AS specialization
           ${isAdmin ? ", d.phone, u.email" : ""},
           COALESCE((
             SELECT json_agg(e.name ORDER BY e.id)
             FROM public.doctor_expertise e WHERE e.doctor_id = d.id
           ), '[]'::json) AS expertise,
           COALESCE((
             SELECT json_agg(json_build_object(
                      'day_of_week', ps.day_of_week,
                      'start_time', to_char(ps.start_time, 'HH24:MI'),
                      'end_time', to_char(ps.end_time, 'HH24:MI'))
                    ORDER BY ps.day_of_week, ps.start_time)
             FROM public.practice_schedules ps
             WHERE ps.doctor_id = d.id AND ps.valid_until IS NULL
           ), '[]'::json) AS schedules
    FROM public.doctors d
    JOIN public.specializations s ON s.id = d.specialization_id
    JOIN public.users u ON u.id = d.user_id
  `;
}

function parseId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function toMinutes(timeString) {
  const [hours, minutes] = timeString.split(":").map(Number);
  return hours * 60 + minutes;
}

function isCoveredBySchedules(appointment, schedules) {
  const day = dayNameOf(appointment.visit_date);
  const visitMin = toMinutes(appointment.visit_time);
  return schedules.some(
    (s) =>
      s.day_of_week === day &&
      toMinutes(s.start_time) <= visitMin &&
      visitMin + 30 <= toMinutes(s.end_time),
  );
}

async function findDoctor(id, isAdmin) {
  const result = await pool.query(`${baseSelect(isAdmin)} WHERE d.id = $1`, [id]);
  return result.rows[0];
}

// Menyimpan ulang bidang penanganan dan jadwal praktik dokter
async function saveExpertiseAndSchedules(client, doctorId, data) {
  await client.query("DELETE FROM public.doctor_expertise WHERE doctor_id = $1", [doctorId]);
  for (const name of data.expertise) {
    await client.query(
      "INSERT INTO public.doctor_expertise (doctor_id, name) VALUES ($1, $2)",
      [doctorId, name],
    );
  }

  await client.query("DELETE FROM public.practice_schedules WHERE doctor_id = $1", [doctorId]);
  for (const s of data.schedules) {
    await client.query(
      "INSERT INTO public.practice_schedules (doctor_id, day_of_week, start_time, end_time) VALUES ($1, $2, $3, $4)",
      [doctorId, s.day_of_week, s.start_time, s.end_time],
    );
  }
}

// Menerjemahkan error database yang umum menjadi respons yang ramah
function handleDbError(error, res) {
  if (error.code === "23505") {
    return res.status(409).json({
      message: "Email sudah terdaftar.",
      errors: { email: "Email sudah terdaftar." },
    });
  }
  if (error.code === "23503") {
    return res.status(400).json({
      message: "Spesialisasi tidak ditemukan.",
      errors: { specialization_id: "Spesialisasi tidak ditemukan." },
    });
  }
  throw error;
}

// ===== Publik: hanya dokter aktif =====

// GET /api/doctors
export async function listPublic(req, res) {
  const result = await pool.query(
    `${baseSelect(false)} WHERE d.is_active = true ORDER BY d.full_name`,
  );
  res.status(200).json({ message: "Data dokter berhasil diambil.", data: result.rows });
}

// GET /api/doctors/:id
export async function getPublic(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(404).json({ message: "Dokter tidak ditemukan." });

  const doctor = await findDoctor(id, false);
  if (!doctor || !doctor.is_active) {
    return res.status(404).json({ message: "Dokter tidak ditemukan." });
  }
  res.status(200).json({ message: "Data dokter berhasil diambil.", data: doctor });
}

// ===== Admin: semua dokter, termasuk yang nonaktif =====

// GET /api/admin/doctors
export async function listAdmin(req, res) {
  const result = await pool.query(`${baseSelect(true)} ORDER BY d.id DESC`);
  res.status(200).json({ message: "Data dokter berhasil diambil.", data: result.rows });
}

// GET /api/admin/doctors/:id
export async function getAdmin(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(404).json({ message: "Dokter tidak ditemukan." });

  const doctor = await findDoctor(id, true);
  if (!doctor) return res.status(404).json({ message: "Dokter tidak ditemukan." });
  res.status(200).json({ message: "Data dokter berhasil diambil.", data: doctor });
}

// POST /api/admin/doctors  (multipart/form-data, kolom file: photo)
export async function createDoctor(req, res) {
  const data = req.doctorData;
  const passwordHash = await bcrypt.hash(data.password, 10);
  let photoUrl = await uploadDoctorPhoto(req.file.buffer);
  let client;
  let began = false;

  try {
    client = await pool.connect();
    await client.query("BEGIN");
    began = true;

    const user = await client.query(
      "INSERT INTO public.users (email, password_hash, role) VALUES ($1, $2, 'doctor') RETURNING id",
      [data.email, passwordHash],
    );

    const doctor = await client.query(
      `INSERT INTO public.doctors
         (user_id, specialization_id, full_name, phone, photo_url,
          experience_years, education, about, consultation_fee)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id`,
      [
        user.rows[0].id, data.specialization_id, data.full_name, data.phone, photoUrl,
        data.experience_years, data.education, data.about, data.consultation_fee,
      ],
    );

    await saveExpertiseAndSchedules(client, doctor.rows[0].id, data);
    await client.query("COMMIT");
    began = false;
    photoUrl = null; // sudah tersimpan di database

    res.status(201).json({
      message: "Dokter berhasil ditambahkan.",
      data: await findDoctor(doctor.rows[0].id, true),
    });
  } catch (error) {
    if (began) await client.query("ROLLBACK");
    if (photoUrl) await deleteDoctorPhoto(photoUrl);
    handleDbError(error, res);
  } finally {
    client?.release();
  }
}

// PUT /api/admin/doctors/:id  (foto dan password boleh tidak dikirim)
export async function updateDoctor(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(404).json({ message: "Dokter tidak ditemukan." });

  const data = req.doctorData;
  const passwordHash = data.password ? await bcrypt.hash(data.password, 10) : null;
  let newPhotoUrl = null;
  let client;
  let began = false;

  try {
    const existingCheck = await pool.query(
      "SELECT user_id, photo_url FROM public.doctors WHERE id = $1",
      [id],
    );
    if (existingCheck.rowCount === 0) {
      return res.status(404).json({ message: "Dokter tidak ditemukan." });
    }

    if (req.file) newPhotoUrl = await uploadDoctorPhoto(req.file.buffer);

    client = await pool.connect();
    await client.query("BEGIN");
    began = true;

    const existing = await client.query(
      "SELECT user_id, photo_url FROM public.doctors WHERE id = $1 FOR UPDATE",
      [id],
    );
    if (existing.rowCount === 0) {
      await client.query("ROLLBACK");
      began = false;
      if (newPhotoUrl) await deleteDoctorPhoto(newPhotoUrl);
      return res.status(404).json({ message: "Dokter tidak ditemukan." });
    }
    const { user_id: userId, photo_url: oldPhotoUrl } = existing.rows[0];

    // Tolak perubahan jadwal jika masih ada janji aktif di luar jadwal baru
    const now = await getClinicNow(client);
    const upcoming = await client.query(
      `SELECT to_char(visit_date, 'YYYY-MM-DD') AS visit_date,
              to_char(visit_time, 'HH24:MI') AS visit_time
       FROM public.appointments
       WHERE doctor_id = $1
         AND status IN ('scheduled', 'confirmed')
         AND (visit_date > $2::date OR (visit_date = $2::date AND visit_time > $3::time))`,
      [id, now.today, now.time],
    );
    const conflicts = upcoming.rows.filter(
      (appt) => !isCoveredBySchedules(appt, data.schedules),
    ).length;

    if (conflicts > 0) {
      await client.query("ROLLBACK");
      began = false;
      if (newPhotoUrl) await deleteDoctorPhoto(newPhotoUrl);
      return res.status(409).json({
        message: `Jadwal tidak dapat diubah karena masih ada ${conflicts} janji mendatang di luar jadwal baru.`,
        errors: {
          schedules: `Masih ada ${conflicts} janji mendatang yang tidak tercakup oleh jadwal baru.`,
        },
      });
    }

    // Password hanya diganti jika admin mengisinya
    await client.query(
      "UPDATE public.users SET email = $1, password_hash = COALESCE($2, password_hash) WHERE id = $3",
      [data.email, passwordHash, userId],
    );

    await client.query(
      `UPDATE public.doctors
       SET specialization_id = $1, full_name = $2, phone = $3,
           experience_years = $4, education = $5, about = $6,
           consultation_fee = $7, photo_url = COALESCE($8, photo_url)
       WHERE id = $9`,
      [
        data.specialization_id, data.full_name, data.phone, data.experience_years,
        data.education, data.about, data.consultation_fee, newPhotoUrl, id,
      ],
    );

    await saveExpertiseAndSchedules(client, id, data);
    await client.query("COMMIT");
    began = false;
    const uploadedNewPhoto = Boolean(newPhotoUrl);
    newPhotoUrl = null; // sudah tersimpan di database

    // Foto lama baru dihapus setelah data baru berhasil disimpan
    if (uploadedNewPhoto) await deleteDoctorPhoto(oldPhotoUrl);

    res.status(200).json({
      message: "Data dokter berhasil diperbarui.",
      data: await findDoctor(id, true),
    });
  } catch (error) {
    if (began) await client.query("ROLLBACK");
    if (newPhotoUrl) await deleteDoctorPhoto(newPhotoUrl);
    handleDbError(error, res);
  } finally {
    client?.release();
  }
}

// PATCH /api/admin/doctors/:id/status  body: { is_active: true | false }
// "Menghapus" dokter berarti menonaktifkan, supaya riwayat janji tetap utuh
export async function setDoctorStatus(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(404).json({ message: "Dokter tidak ditemukan." });

  const isActive = req.body?.is_active;
  if (typeof isActive !== "boolean") {
    return res.status(400).json({ message: "is_active harus berupa true atau false." });
  }

  if (!isActive) {
    const now = await getClinicNow(pool);
    const upcoming = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM public.appointments
       WHERE doctor_id = $1
         AND status IN ('scheduled', 'confirmed')
         AND (visit_date > $2::date OR (visit_date = $2::date AND visit_time > $3::time))`,
      [id, now.today, now.time],
    );

    if (upcoming.rows[0].total > 0) {
      return res.status(409).json({
        message: `Dokter tidak dapat dinonaktifkan karena masih memiliki ${upcoming.rows[0].total} janji mendatang yang aktif.`,
      });
    }
  }

  const result = await pool.query(
    "UPDATE public.doctors SET is_active = $1 WHERE id = $2 RETURNING id",
    [isActive, id],
  );
  if (result.rowCount === 0) {
    return res.status(404).json({ message: "Dokter tidak ditemukan." });
  }

  res.status(200).json({
    message: isActive ? "Dokter berhasil diaktifkan." : "Dokter berhasil dinonaktifkan.",
    data: await findDoctor(id, true),
  });
}

// Jam praktik dipecah per 30 menit, dikurangi jam yang sudah dipesan
// (janji yang dibatalkan tidak dihitung) dan jam yang sudah lewat hari ini.
const SLOTS_QUERY = `
  SELECT DISTINCT to_char(slot, 'HH24:MI') AS time
  FROM public.practice_schedules ps
  CROSS JOIN LATERAL generate_series(
    $2::date + ps.start_time,
    $2::date + ps.end_time - interval '30 minutes',
    interval '30 minutes'
  ) AS slot
  WHERE ps.doctor_id = $1
    AND ps.day_of_week = $3::public.day_name
    AND ps.valid_from <= $2::date
    AND (ps.valid_until IS NULL OR ps.valid_until >= $2::date)
    AND NOT EXISTS (
      SELECT 1 FROM public.appointments a
      WHERE a.doctor_id = ps.doctor_id
        AND a.visit_date = $2::date
        AND a.visit_time = slot::time
        AND a.status <> 'cancelled'
    )
    AND slot > (now() AT TIME ZONE 'Asia/Jakarta')
  ORDER BY 1
`;

// GET /api/doctors/:id/slots?date=YYYY-MM-DD
export async function getSlots(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(404).json({ message: "Dokter tidak ditemukan." });

  const date = req.query.date;
  if (!isRealDate(date)) {
    return res.status(400).json({
      message: "Tanggal tidak valid.",
      errors: { visit_date: "Tanggal tidak valid." },
    });
  }

  const doctor = await pool.query("SELECT is_active FROM public.doctors WHERE id = $1", [id]);
  if (doctor.rowCount === 0 || !doctor.rows[0].is_active) {
    return res.status(404).json({ message: "Dokter tidak ditemukan." });
  }

  const now = await getClinicNow(pool);
  if (date < now.today) {
    return res.status(400).json({
      message: "Tanggal tidak boleh yang sudah lewat.",
      errors: { visit_date: "Tanggal tidak boleh yang sudah lewat." },
    });
  }
  if (daysBetween(now.today, date) > MAX_DAYS_AHEAD) {
    return res.status(400).json({
      message: "Tanggal terlalu jauh.",
      errors: { visit_date: `Janji maksimal ${MAX_DAYS_AHEAD} hari ke depan.` },
    });
  }

  const result = await pool.query(SLOTS_QUERY, [id, date, dayNameOf(date)]);
  res.status(200).json({
    message: "Jam tersedia berhasil diambil.",
    data: result.rows.map((row) => row.time),
  });
}
