import pool from "../db.js";

// Transfer, QRIS, dan kartu langsung dianggap lunas (simulasi).
// Tunai menunggu dibayar di klinik.
const ONLINE_METHODS = ["transfer", "qris", "card"];
const METHODS = [...ONLINE_METHODS, "cash"];

// Janji dengan status ini boleh dibayar (selesai pun boleh, untuk bayar setelah konsultasi)
const PAYABLE_STATUSES = ["scheduled", "confirmed", "completed"];

const PAYMENT_COLUMNS =
  "id, appointment_id, amount::float8 AS amount, method, status, paid_at, created_at";

// POST /api/payments  body: { appointment_id, method }  (khusus pasien)
// Nominal diambil dari tarif dokter, bukan dari kiriman pasien.
export async function createPayment(req, res) {
  const appointmentId = Number(req.body?.appointment_id);
  const method = req.body?.method;

  const errors = {};
  if (!Number.isSafeInteger(appointmentId) || appointmentId < 1) {
    errors.appointment_id = "Janji wajib dipilih.";
  }
  if (!METHODS.includes(method)) {
    errors.method = "Metode pembayaran wajib dipilih.";
  }
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ message: "Data tidak valid.", errors });
  }

  let client;
  let began = false;

  async function reject(status, message) {
    await client.query("ROLLBACK");
    began = false;
    return res.status(status).json({ message });
  }

  try {
    client = await pool.connect();
    await client.query("BEGIN");
    began = true;

    // Kunci janjinya, dan pastikan milik pasien yang login
    const appointment = await client.query(
      `SELECT a.status, d.consultation_fee::float8 AS fee
       FROM public.appointments a
       JOIN public.patients p ON p.id = a.patient_id
       JOIN public.doctors d ON d.id = a.doctor_id
       WHERE a.id = $1 AND p.user_id = $2
       FOR UPDATE OF a`,
      [appointmentId, req.user.id],
    );
    if (appointment.rowCount === 0) return await reject(404, "Janji tidak ditemukan.");

    const { status: appointmentStatus, fee } = appointment.rows[0];
    if (!PAYABLE_STATUSES.includes(appointmentStatus)) {
      return await reject(409, "Janji dengan status ini tidak bisa dibayar.");
    }

    const existing = await client.query(
      `SELECT id, status FROM public.payments
       WHERE appointment_id = $1 AND status IN ('paid', 'pending')
       ORDER BY id DESC`,
      [appointmentId],
    );
    if (existing.rows.some((row) => row.status === "paid")) {
      return await reject(409, "Janji ini sudah dibayar.");
    }

    const newStatus = ONLINE_METHODS.includes(method) ? "paid" : "pending";
    const pending = existing.rows.find((row) => row.status === "pending");

    let payment;
    if (pending) {
      // Pasien mengganti metode pada pembayaran yang masih menunggu
      payment = await client.query(
        `UPDATE public.payments
         SET method = $2::public.payment_method,
             status = $3::public.payment_status,
             paid_at = CASE WHEN $3::public.payment_status = 'paid' THEN now() END
         WHERE id = $1
         RETURNING ${PAYMENT_COLUMNS}`,
        [pending.id, method, newStatus],
      );
    } else {
      payment = await client.query(
        `INSERT INTO public.payments (appointment_id, amount, method, status, paid_at)
         VALUES ($1, $2, $3::public.payment_method, $4::public.payment_status,
                 CASE WHEN $4::public.payment_status = 'paid' THEN now() END)
         RETURNING ${PAYMENT_COLUMNS}`,
        [appointmentId, fee, method, newStatus],
      );
    }

    await client.query("COMMIT");
    began = false;

    res.status(pending ? 200 : 201).json({
      message:
        newStatus === "paid"
          ? "Pembayaran berhasil."
          : "Pembayaran tunai dicatat. Silakan bayar di kasir klinik.",
      data: payment.rows[0],
    });
  } catch (error) {
    if (began) await client.query("ROLLBACK");

    // 23505 = janji ini baru saja dibayar dari permintaan lain (indeks unik)
    if (error.code === "23505") {
      return res.status(409).json({ message: "Janji ini sudah dibayar." });
    }

    throw error;
  } finally {
    client?.release();
  }
}
