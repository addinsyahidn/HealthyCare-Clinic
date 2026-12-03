// Pemformat tampilan dan pembantu tanggal

// Janji maksimal sekian hari ke depan (sama dengan batas di backend)
export const MAX_DAYS_AHEAD = 60;

function toDateString(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Tanggal hari ini di komputer pengguna, berformat YYYY-MM-DD
export function todayString() {
  return toDateString(new Date());
}

// "2026-12-01" + 60 hari -> "2027-01-30"
export function addDays(dateString, days) {
  const [year, month, day] = dateString.split("-").map(Number);
  return toDateString(new Date(year, month - 1, day + days));
}

// "2026-12-01" -> "Selasa, 1 Desember 2026"
export function formatDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatRupiah(value) {
  return `Rp ${Number(value).toLocaleString("id-ID")}`;
}

// Jam sekarang di komputer pengguna, berformat HH:MM
export function currentTimeString() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

// Tanggal dan jam saat ini menurut zona waktu klinik (WIB / Asia/Jakarta)
export function clinicTodayString() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function clinicCurrentTimeString() {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    hourCycle: "h23",
  }).format(new Date());
}

// "2026-11-21T08:55:39.405Z" -> "21 November 2026 pukul 15.55"
export function formatDateTime(isoString) {
  return new Date(isoString).toLocaleString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// "2026-12-01" -> "1 Des 2026"
export function formatDateShort(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// "2026-11-21T08:55:39.405Z" -> "21 Nov 2026"
export function formatDay(isoString) {
  return new Date(isoString).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
