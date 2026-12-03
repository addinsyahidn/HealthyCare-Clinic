import pool from "../db.js";
import { isRealDate, getClinicNow } from "../utils/clinicTime.js";
import { writeStatusLog } from "../utils/appointmentLog.js";
import { settlePaymentsOnCancel, expirePendingPayments } from "../utils/paymentRules.js";

const STATUSES = ["scheduled", "confirmed", "checked_in", "completed", "cancelled", "no_show"];

// Aturan perpindahan status oleh dokter.
//   from       : status asal yang boleh
//   when       : "notPast" = tanggal janji belum lewat (hari ini atau nanti)
//                "started" = jam janji sudah tiba atau lewat
//   label      : dipakai untuk menyusun pesan
const TRANSITIONS = {
  confirmed: { from: ["scheduled"], when: "notPast", label: "dikonfirmasi", note: "Janji dikonfirmasi oleh dokter" },
  completed: { from: ["confirmed"], when: "started", label: "diselesaikan", note: "Konsultasi selesai" },
  no_show: { from: ["scheduled", "confirmed"], when: "started", label: "ditandai tidak hadir", note: "Pasien tidak hadir" },
  cancelled: { from: ["scheduled", "confirmed"], when: "notPast", label: "dibatalkan", reasonRequired: true },
};

// Tanggal dan jam dikirim sebagai teks supaya tidak bergeser zona waktu
const APPOINTMENT_SELECT = `
  SELECT a.id, a.complaint,
         to_char(a.visit_date, 'YYYY-MM-DD') AS visit_date,
         to_char(a.visit_time, 'HH24:MI') AS visit_time,
         a.status, a.created_at, a.cancelled_at, a.cancellation_reason,
         p.full_name AS patient_name, p.phone AS patient_phone,
         pay.status AS payment_status, pay.method AS payment_method
  FROM public.appointments a
  JOIN public.patients p ON p.id = a.patient_id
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

// GET /api/doctor-appointments?date=YYYY-MM-DD&status=...  (keduanya opsional)
export async function listAppointments(req, res) {
  const { date, status } = req.query;
  const where = ["a.doctor_id = $1"];
  const params = [req.doctor.id];

  if (date !== undefined) {
    if (typeof date !== "string" || !isRealDate(date)) {
      return res.status(400).json({ message: "Tanggal tidak valid.", errors: { date: "Tanggal tidak valid." } });
    }
    params.push(date);
    where.push(`a.visit_date = $${params.length}::date`);
  }

  if (status !== undefined) {
    if (typeof status !== "string" || !STATUSES.includes(status)) {
      return res.status(400).json({ message: "Status tidak valid.", errors: { status: "Status tidak valid." } });
    }
    params.push(status);
    where.push(`a.status = $${params.length}::public.appointment_status`);
  }

  const result = await pool.query(
    `${APPOINTMENT_SELECT}
     WHERE ${where.join(" AND ")}
     ORDER BY a.visit_date, a.visit_time, a.id
     LIMIT 200`,
    params,
  );
  res.status(200).json({ message: "Data janji berhasil diambil.", data: result.rows });
}

// GET /api/doctor-appointments/summary  (angka ringkasan untuk kartu di halaman dokter)
export async function getSummary(req, res) {
  const now = await getClinicNow(pool);
  const result = await pool.query(
    `SELECT
       (COUNT(*) FILTER (WHERE a.visit_date = $2::date AND a.status <> 'cancelled'))::int AS today,
       (COUNT(*) FILTER (WHERE a.status = 'scheduled' AND a.visit_date >= $2::date))::int AS pending,
       (COUNT(*) FILTER (WHERE a.status = 'completed'
          AND to_char(a.visit_date, 'YYYY-MM') = to_char($2::date, 'YYYY-MM')))::int AS completed_month
     FROM public.appointments a
     WHERE a.doctor_id = $1`,
    [req.doctor.id, now.today],
  );
  res.status(200).json({ message: "Ringkasan berhasil diambil.", data: result.rows[0] });
}

// PATCH /api/doctor-appointments/:id/status  body: { status, reason? }
export async function changeStatus(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(404).json({ message: "Janji tidak ditemukan." });

  const target = req.body?.status;
  const rule = Object.hasOwn(TRANSITIONS, target) ? TRANSITIONS[target] : null;
  if (!rule) {
    return res.status(400).json({ message: "Status tujuan tidak valid.", errors: { status: "Status tujuan tidak valid." } });
  }

  // Pembatalan wajib disertai alasan
  let reason = null;
  if (rule.reasonRequired) {
    reason = String(req.body?.reason ?? "").trim();
    if (reason.length < 3 || reason.length > 300) {
      const message = reason.length < 3 ? "Alasan minimal 3 karakter." : "Alasan maksimal 300 karakter.";
      return res.status(400).json({ message, errors: { reason: message } });
    }
  }

  let client;
  let began = false;

  // Menutup transaksi lalu membalas dengan pesan penolakan
  async function reject(status, message) {
    await client.query("ROLLBACK");
    began = false;
    return res.status(status).json({ message });
  }

  try {
    client = await pool.connect();
    await client.query("BEGIN");
    began = true;

    // Kunci barisnya, dan pastikan janji ini milik dokter yang login
    const current = await client.query(
      `SELECT status,
              to_char(visit_date, 'YYYY-MM-DD') AS visit_date,
              to_char(visit_time, 'HH24:MI') AS visit_time
       FROM public.appointments
       WHERE id = $1 AND doctor_id = $2
       FOR UPDATE`,
      [id, req.doctor.id],
    );
    if (current.rowCount === 0) return await reject(404, "Janji tidak ditemukan.");

    const { status: oldStatus, visit_date, visit_time } = current.rows[0];

    if (!rule.from.includes(oldStatus)) {
      return await reject(409, `Janji dengan status ini tidak bisa ${rule.label}.`);
    }

    const now = await getClinicNow(client);
    const started = visit_date < now.today || (visit_date === now.today && visit_time <= now.time);
    const notPast = visit_date >= now.today;

    if (rule.when === "started" && !started) {
      return await reject(409, `Janji belum dimulai, belum bisa ${rule.label}.`);
    }
    if (rule.when === "notPast" && !notPast) {
      return await reject(409, `Janji yang sudah lewat tidak bisa ${rule.label}.`);
    }

    if (target === "cancelled") {
      await client.query(
        `UPDATE public.appointments
         SET status = 'cancelled', cancelled_at = now(), cancellation_reason = $2
         WHERE id = $1`,
        [id, reason],
      );
    } else {
      await client.query(
        "UPDATE public.appointments SET status = $2::public.appointment_status WHERE id = $1",
        [id, target],
      );
    }

    await writeStatusLog(client, id, oldStatus, target, "doctor", reason || rule.note);

    // Pembayaran ikut menyesuaikan: batal -> kembalikan / kedaluwarsakan, tidak hadir -> kedaluwarsakan yang menunggu
    if (target === "cancelled") await settlePaymentsOnCancel(client, id);
    if (target === "no_show") await expirePendingPayments(client, id);

    await client.query("COMMIT");
    began = false;

    const updated = await pool.query(`${APPOINTMENT_SELECT} WHERE a.id = $1`, [id]);
    res.status(200).json({ message: "Status janji berhasil diperbarui.", data: updated.rows[0] });
  } catch (error) {
    if (began) await client.query("ROLLBACK");
    throw error;
  } finally {
    client?.release();
  }
}
