import pool from "../db.js";
import { isRealDate, getClinicNow } from "../utils/clinicTime.js";

const APPOINTMENT_STATUSES = ["scheduled", "confirmed", "checked_in", "completed", "cancelled", "no_show"];
const PAYMENT_STATUSES = ["pending", "paid", "failed", "expired", "refunded"];

// Pembayaran hanya sah untuk janji yang masih berlaku (bukan batal / tidak hadir)
const PAYABLE_STATUSES = ["scheduled", "confirmed", "completed"];

// Pembayaran terbaik untuk satu janji: yang lunas didahulukan, lalu yang terbaru
const LATEST_PAYMENT = `
  LEFT JOIN LATERAL (
    SELECT id, status, method, amount::float8 AS amount
    FROM public.payments
    WHERE appointment_id = a.id
    ORDER BY (status = 'paid') DESC, id DESC
    LIMIT 1
  ) pay ON true
`;

// GET /api/admin/summary  (angka untuk kartu di dashboard admin)
export async function getSummary(req, res) {
  const now = await getClinicNow(pool);
  const result = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM public.doctors WHERE is_active)::int AS active_doctors,
       (SELECT COUNT(*) FROM public.patients)::int AS patients,
       (SELECT COUNT(*) FROM public.appointments
          WHERE visit_date = $1::date AND status <> 'cancelled')::int AS appointments_today,
       (SELECT COALESCE(SUM(amount), 0) FROM public.payments
          WHERE status = 'paid'
            AND to_char(paid_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM') = to_char($1::date, 'YYYY-MM'))::float8 AS revenue_month,
       (SELECT COUNT(*) FROM public.payments
          WHERE status = 'pending' AND method = 'cash')::int AS pending_cash`,
    [now.today],
  );
  res.status(200).json({ message: "Ringkasan berhasil diambil.", data: result.rows[0] });
}

// GET /api/admin/appointments?date=&status=&payment_status=  (semuanya opsional)
// payment_status="unpaid" hanya menampilkan janji aktif/selesai yang belum punya pembayaran
export async function listAppointments(req, res) {
  const { date, status, payment_status: paymentStatus } = req.query;
  const where = [];
  const params = [];

  function invalid(field, message) {
    return res.status(400).json({ message, errors: { [field]: message } });
  }

  if (date !== undefined) {
    if (typeof date !== "string" || !isRealDate(date)) return invalid("date", "Tanggal tidak valid.");
    params.push(date);
    where.push(`a.visit_date = $${params.length}::date`);
  }

  if (status !== undefined) {
    if (typeof status !== "string" || !APPOINTMENT_STATUSES.includes(status)) {
      return invalid("status", "Status tidak valid.");
    }
    params.push(status);
    where.push(`a.status = $${params.length}::public.appointment_status`);
  }

  if (paymentStatus !== undefined) {
    if (paymentStatus === "unpaid") {
      params.push(PAYABLE_STATUSES);
      where.push(`pay.id IS NULL AND a.status = ANY($${params.length}::public.appointment_status[])`);
    } else if (typeof paymentStatus === "string" && PAYMENT_STATUSES.includes(paymentStatus)) {
      params.push(paymentStatus);
      where.push(`pay.status = $${params.length}::public.payment_status`);
    } else {
      return invalid("payment_status", "Status pembayaran tidak valid.");
    }
  }

  const result = await pool.query(
    `SELECT a.id,
            to_char(a.visit_date, 'YYYY-MM-DD') AS visit_date,
            to_char(a.visit_time, 'HH24:MI') AS visit_time,
            a.status,
            p.full_name AS patient_name,
            d.full_name AS doctor_name,
            s.name AS specialization,
            pay.id AS payment_id, pay.status AS payment_status,
            pay.method AS payment_method, pay.amount AS payment_amount
     FROM public.appointments a
     JOIN public.patients p ON p.id = a.patient_id
     JOIN public.doctors d ON d.id = a.doctor_id
     JOIN public.specializations s ON s.id = d.specialization_id
     ${LATEST_PAYMENT}
     ${where.length > 0 ? `WHERE ${where.join(" AND ")}` : ""}
     ORDER BY a.visit_date DESC, a.visit_time DESC, a.id DESC
     LIMIT 200`,
    params,
  );
  res.status(200).json({ message: "Data janji berhasil diambil.", data: result.rows });
}

// GET /api/admin/patients?q=nama
export async function listPatients(req, res) {
  const q = req.query.q;
  if (q !== undefined && typeof q !== "string") {
    return res.status(400).json({ message: "Pencarian tidak valid." });
  }

  const params = [];
  let where = "";
  if (q && q.trim() !== "") {
    // Tanda % dan _ dari pengguna dianggap huruf biasa, bukan karakter pengganti
    params.push(`%${q.trim().replace(/[\\%_]/g, "\\$&")}%`);
    where = "WHERE p.full_name ILIKE $1 ESCAPE '\\'";
  }

  const result = await pool.query(
    `SELECT p.id, p.full_name, u.email, p.phone, p.created_at,
            (SELECT COUNT(*) FROM public.appointments a WHERE a.patient_id = p.id)::int AS appointment_count
     FROM public.patients p
     JOIN public.users u ON u.id = p.user_id
     ${where}
     ORDER BY p.id DESC
     LIMIT 200`,
    params,
  );
  res.status(200).json({ message: "Data pasien berhasil diambil.", data: result.rows });
}

// PATCH /api/admin/payments/:id/paid
// Hanya pembayaran TUNAI yang masih MENUNGGU, dan janjinya masih berlaku
export async function markCashPaid(req, res) {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(404).json({ message: "Pembayaran tidak ditemukan." });
  }

  try {
    const result = await pool.query(
      `UPDATE public.payments p
       SET status = 'paid', paid_at = now()
       WHERE p.id = $1 AND p.method = 'cash' AND p.status = 'pending'
         AND EXISTS (
           SELECT 1 FROM public.appointments a
           WHERE a.id = p.appointment_id AND a.status = ANY($2::public.appointment_status[])
         )
       RETURNING p.id, p.appointment_id, p.amount::float8 AS amount, p.method, p.status, p.paid_at`,
      [id, PAYABLE_STATUSES],
    );

    if (result.rowCount === 0) {
      const exists = await pool.query("SELECT 1 FROM public.payments WHERE id = $1", [id]);
      if (exists.rowCount === 0) {
        return res.status(404).json({ message: "Pembayaran tidak ditemukan." });
      }
      return res.status(409).json({
        message: "Hanya pembayaran tunai yang masih menunggu yang bisa ditandai lunas.",
      });
    }

    res.status(200).json({ message: "Pembayaran ditandai lunas.", data: result.rows[0] });
  } catch (error) {
    // 23505 = janji ini sudah punya pembayaran lunas lain (indeks unik)
    if (error.code === "23505") {
      return res.status(409).json({ message: "Janji ini sudah memiliki pembayaran lunas." });
    }
    throw error;
  }
}
