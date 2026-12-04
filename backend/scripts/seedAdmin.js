// Membuat akun admin pertama dari ADMIN_EMAIL dan ADMIN_PASSWORD di .env
// Jalankan: npm run seed:admin
import bcrypt from "bcryptjs";
import pool from "../db.js";

const email = String(process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
const password = String(process.env.ADMIN_PASSWORD ?? "");

async function seedAdmin() {
  if (!email || password.length < 8) {
    console.error("ADMIN_EMAIL wajib diisi dan ADMIN_PASSWORD minimal 8 karakter di .env");
    process.exitCode = 1;
    return;
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO public.users (email, password_hash, role)
       VALUES ($1, $2, 'admin')
       ON CONFLICT (email) DO NOTHING
       RETURNING id`,
      [email, passwordHash],
    );

    if (result.rowCount === 0) {
      console.log(`Akun dengan email ${email} sudah ada, tidak ada yang diubah.`);
    } else {
      console.log(`Admin berhasil dibuat: ${email}`);
    }
  } catch (error) {
    console.error("Gagal membuat admin:", error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

seedAdmin();
