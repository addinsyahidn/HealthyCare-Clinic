// Pembantu tanggal dan waktu untuk jadwal klinik (zona waktu WIB)

const DAY_NAMES = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

// Janji hanya boleh dibuat sampai sekian hari ke depan
export const MAX_DAYS_AHEAD = 60;

// "2026-12-01" -> true jika formatnya benar dan tanggalnya ada di kalender
export function isRealDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

// "2026-12-01" -> "tuesday" (sesuai ENUM day_name di database)
export function dayNameOf(value) {
  return DAY_NAMES[new Date(`${value}T00:00:00Z`).getUTCDay()];
}

// Selisih hari antara dua tanggal berformat YYYY-MM-DD
export function daysBetween(from, to) {
  return Math.round((new Date(`${to}T00:00:00Z`) - new Date(`${from}T00:00:00Z`)) / 86400000);
}

// Tanggal dan jam saat ini di WIB, diambil dari database agar konsisten
export async function getClinicNow(db) {
  const result = await db.query(`
    SELECT to_char(now() AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') AS today,
           to_char(now() AT TIME ZONE 'Asia/Jakarta', 'HH24:MI') AS time
  `);
  return result.rows[0];
}
