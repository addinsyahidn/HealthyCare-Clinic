import pool from "../db.js";

// Dipasang setelah authenticate + authorize("doctor").
// Dokter yang dinonaktifkan langsung ditolak, tanpa menunggu tokennya habis.
export default async function requireActiveDoctor(req, res, next) {
  const result = await pool.query(
    "SELECT id, is_active FROM public.doctors WHERE user_id = $1",
    [req.user.id],
  );
  const doctor = result.rows[0];

  if (!doctor || !doctor.is_active) {
    return res.status(403).json({ message: "Akun dokter tidak aktif." });
  }

  req.doctor = { id: doctor.id }; // dipakai controller untuk membatasi data ke dokter ini
  next();
}
