import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "../db.js";

// Query dasar: data akun + nama tampilan dari tabel pasien/dokter
const USER_QUERY = `
  SELECT u.id, u.email, u.password_hash, u.role,
         COALESCE(p.full_name, d.full_name, 'Admin') AS name,
         d.is_active AS doctor_active
  FROM public.users u
  LEFT JOIN public.patients p ON p.user_id = u.id
  LEFT JOIN public.doctors d ON d.user_id = u.id
`;

function createToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: "1d",
  });
}

// POST /api/auth/register  (khusus pasien)
export async function register(req, res) {
  const { full_name, email, phone, password } = req.body;
  const passwordHash = await bcrypt.hash(password, 10);

  let client;
  let began = false;

  try {
    client = await pool.connect();
    await client.query("BEGIN");
    began = true;

    const user = await client.query(
      "INSERT INTO public.users (email, password_hash, role) VALUES ($1, $2, 'patient') RETURNING id, email, role",
      [email, passwordHash],
    );

    await client.query(
      "INSERT INTO public.patients (user_id, full_name, phone) VALUES ($1, $2, $3)",
      [user.rows[0].id, full_name, phone],
    );

    await client.query("COMMIT");
    began = false;

    res.status(201).json({
      message: "Pendaftaran berhasil.",
      data: { ...user.rows[0], name: full_name },
    });
  } catch (error) {
    if (began) await client.query("ROLLBACK");

    // 23505 = pelanggaran data unik (email sudah dipakai)
    if (error.code === "23505") {
      return res.status(409).json({
        message: "Email sudah terdaftar.",
        errors: { email: "Email sudah terdaftar." },
      });
    }

    throw error;
  } finally {
    client?.release();
  }
}

// POST /api/auth/login
export async function login(req, res) {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const password = String(req.body?.password ?? "");
  const portal = String(req.body?.portal ?? "").trim();

  if (!email || !password) {
    return res.status(400).json({ message: "Email dan password wajib diisi." });
  }

  const result = await pool.query(`${USER_QUERY} WHERE u.email = $1`, [email]);
  const user = result.rows[0];

  // Pesan umum yang sama untuk email salah, password salah, maupun portal salah
  const valid =
    Boolean(user) &&
    (await bcrypt.compare(password, user.password_hash)) &&
    user.role === portal;

  if (!valid) {
    return res.status(401).json({ message: "Email atau password salah." });
  }

  if (user.role === "doctor" && user.doctor_active === false) {
    return res.status(403).json({ message: "Akun dokter tidak aktif." });
  }

  res.status(200).json({
    message: "Login berhasil.",
    token: createToken(user),
    data: { id: user.id, email: user.email, role: user.role, name: user.name },
  });
}

// GET /api/auth/me  (butuh token)
export async function me(req, res) {
  const result = await pool.query(`${USER_QUERY} WHERE u.id = $1`, [req.user.id]);
  const user = result.rows[0];

  if (!user) {
    return res.status(401).json({ message: "Akun tidak ditemukan." });
  }

  res.status(200).json({
    message: "Data user berhasil diambil.",
    data: { id: user.id, email: user.email, role: user.role, name: user.name },
  });
}
