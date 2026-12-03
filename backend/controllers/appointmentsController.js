import pool from "../db.js";
import { MAX_DAYS_AHEAD, dayNameOf, daysBetween, getClinicNow } from "../utils/clinicTime.js";
import { writeStatusLog } from "../utils/appointmentLog.js";
import { settlePaymentsOnCancel } from "../utils/paymentRules.js";

// Tanggal dan jam dikirim sebagai teks (to_char) supaya tidak bergeser zona waktu
const APPOINTMENT_SELECT = `
  SELECT a.id, a.doctor_id, a.complaint,
         to_char(a.visit_date, 'YYYY-MM-DD') AS visit_date,
         to_char(a.visit_time, 'HH24:MI') AS visit_time,
         a.status, a.created_at, a.cancelled_at, a.cancellation_reason,
         d.full_name AS doctor_name, d.photo_url AS doctor_photo,
         s.name AS specialization,
         d.consultation_fee::float8 AS consultation_fee,
         pay.status AS payment_status, pay.method AS payment_method
  FROM public.appointments a
  JOIN public.doctors d ON d.id = a.doctor_id
  JOIN public.specializations s ON s.id = d.specialization_id
  LEFT JOIN LATERAL (
    SELECT status, method FROM public.payments
    WHERE appointment_id = a.id
    ORDER BY (status = 'paid') DESC, id DESC
    LIMIT 1
  ) pay ON true
`;

function parseId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

// POST /api/appointments  (khusus pasien)
// Nama pasien diambil dari akun, tidak dikirim dari form.
export async function createAppointment(req, res) {
  const { doctor_id, visit_date, visit_time, complaint } = req.appointmentData;
  let client;
  let began = false;

  try {
    client = await pool.connect();

    const patient = await client.query(
      "SELECT id FROM public.patients WHERE user_id = $1",
      [req.user.id],
    );
    if (patient.rowCount === 0) {
      return res.status(403).json({ message: "Profil pasien tidak ditemukan." });
    }

    const doctor = await client.query(
      "SELECT is_active FROM public.doctors WHERE id = $1",
      [doctor_id],
    );
    if (doctor.rowCount === 0 || !doctor.rows[0].is_active) {
      return res.status(404).json({
        message: "Dokter tidak ditemukan.",
        errors: { doctor_id: "Dokter tidak ditemukan." },
      });
    }

    // Tanggal dan jam tidak boleh yang sudah lewat, dan maksimal 60 hari ke depan
    const now = await getClinicNow(client);
    if (visit_date < now.today || (visit_date === now.today && visit_time <= now.time)) {
      return res.status(400).json({
        message: "Waktu janji tidak boleh yang sudah lewat.",
        errors: { visit_date: "Tanggal dan jam tidak boleh yang sudah lewat." },
      });
    }
    if (daysBetween(now.today, visit_date) > MAX_DAYS_AHEAD) {
      return res.status(400).json({
        message: "Tanggal terlalu jauh.",
        errors: { visit_date: `Janji maksimal ${MAX_DAYS_AHEAD} hari ke depan.` },
      });
    }

    // Jam harus berada di dalam jadwal praktik dokter pada hari itu
    const schedule = await client.query(
      `SELECT 1 FROM public.practice_schedules
       WHERE doctor_id = $1
         AND day_of_week = $2::public.day_name
         AND valid_from <= $3::date
         AND (valid_until IS NULL OR valid_until >= $3::date)
         AND start_time <= $4::time
         AND $4::time + interval '30 minutes' <= end_time
       LIMIT 1`,
      [doctor_id, dayNameOf(visit_date), visit_date, visit_time],
    );
    if (schedule.rowCount === 0) {
      return res.status(400).json({
        message: "Jam di luar jadwal praktik dokter.",
        errors: { visit_time: "Jam tersebut di luar jadwal praktik dokter." },
      });
    }

    await client.query("BEGIN");
    began = true;

    const inserted = await client.query(
      `INSERT INTO public.appointments (doctor_id, patient_id, complaint, visit_date, visit_time)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [doctor_id, patient.rows[0].id, complaint, visit_date, visit_time],
    );
    const appointmentId = inserted.rows[0].id;

    await writeStatusLog(client, appointmentId, null, "scheduled", "patient", "Janji dibuat oleh pasien");
    await client.query("COMMIT");
    began = false;

    const created = await pool.query(`${APPOINTMENT_SELECT} WHERE a.id = $1`, [appointmentId]);
    res.status(201).json({ message: "Janji temu berhasil dibuat.", data: created.rows[0] });
  } catch (error) {
    if (began) await client.query("ROLLBACK");

    // 23505 = slot yang sama baru saja dipesan orang lain (indeks unik)
    if (error.code === "23505") {
      return res.status(409).json({
        message: "Jam tersebut baru saja dipesan orang lain.",
        errors: { visit_time: "Jam tersebut baru saja dipesan orang lain. Pilih jam lain." },
      });
    }

    throw error;
  } finally {
    client?.release();
  }
}

// GET /api/appointments/me  (riwayat janji milik pasien yang login)
export async function listMine(req, res) {
  const result = await pool.query(
    `${APPOINTMENT_SELECT}
     JOIN public.patients p ON p.id = a.patient_id
     WHERE p.user_id = $1
     ORDER BY a.visit_date DESC, a.visit_time DESC, a.id DESC`,
    [req.user.id],
  );
  res.status(200).json({ message: "Riwayat janji berhasil diambil.", data: result.rows });
}

// PATCH /api/appointments/:id/cancel  body: { reason }
export async function cancelAppointment(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(404).json({ message: "Janji tidak ditemukan." });

  const reason = String(req.body?.reason ?? "").trim();
  if (reason.length < 3 || reason.length > 300) {
    const message = reason.length < 3 ? "Alasan minimal 3 karakter." : "Alasan maksimal 300 karakter.";
    return res.status(400).json({ message, errors: { reason: message } });
  }

  let client;
  let began = false;

  try {
    client = await pool.connect();
    await client.query("BEGIN");
    began = true;

    // Kunci barisnya, dan pastikan janji ini milik pasien yang login
    const current = await client.query(
      `SELECT a.status,
              to_char(a.visit_date, 'YYYY-MM-DD') AS visit_date,
              to_char(a.visit_time, 'HH24:MI') AS visit_time
       FROM public.appointments a
       JOIN public.patients p ON p.id = a.patient_id
       WHERE a.id = $1 AND p.user_id = $2
       FOR UPDATE OF a`,
      [id, req.user.id],
    );

    if (current.rowCount === 0) {
      await client.query("ROLLBACK");
      began = false;
      return res.status(404).json({ message: "Janji tidak ditemukan." });
    }

    const { status, visit_date, visit_time } = current.rows[0];

    if (status !== "scheduled" && status !== "confirmed") {
      await client.query("ROLLBACK");
      began = false;
      return res.status(409).json({ message: "Janji dengan status ini tidak bisa dibatalkan." });
    }

    const now = await getClinicNow(client);
    if (visit_date < now.today || (visit_date === now.today && visit_time <= now.time)) {
      await client.query("ROLLBACK");
      began = false;
      return res.status(409).json({ message: "Janji yang sudah lewat tidak bisa dibatalkan." });
    }

    await client.query(
      `UPDATE public.appointments
       SET status = 'cancelled', cancelled_at = now(), cancellation_reason = $2
       WHERE id = $1`,
      [id, reason],
    );
    await writeStatusLog(client, id, status, "cancelled", "patient", reason);
    await settlePaymentsOnCancel(client, id); // lunas -> dikembalikan, menunggu -> kedaluwarsa
    await client.query("COMMIT");
    began = false;

    const updated = await pool.query(`${APPOINTMENT_SELECT} WHERE a.id = $1`, [id]);
    res.status(200).json({ message: "Janji temu berhasil dibatalkan.", data: updated.rows[0] });
  } catch (error) {
    if (began) await client.query("ROLLBACK");
    throw error;
  } finally {
    client?.release();
  }
}
