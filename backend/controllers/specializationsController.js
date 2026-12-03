import pool from "../db.js";

// GET /api/specializations
export async function listSpecializations(req, res) {
  const result = await pool.query("SELECT id, name FROM public.specializations ORDER BY name");
  res.status(200).json({ message: "Data spesialisasi berhasil diambil.", data: result.rows });
}
