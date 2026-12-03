// Nama hari: nilai (sama dengan ENUM day_name di database) dan label tampilan
export const DAYS = [
  { value: "monday", label: "Senin" },
  { value: "tuesday", label: "Selasa" },
  { value: "wednesday", label: "Rabu" },
  { value: "thursday", label: "Kamis" },
  { value: "friday", label: "Jumat" },
  { value: "saturday", label: "Sabtu" },
  { value: "sunday", label: "Minggu" },
];

export function dayLabel(value) {
  return DAYS.find((day) => day.value === value)?.label || value;
}

// Urutan hari menurut JavaScript (getDay): 0 = Minggu
const JS_DAY_VALUES = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

// "2026-12-01" -> "tuesday"
export function dayValueOfDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return JS_DAY_VALUES[new Date(year, month - 1, day).getDay()];
}

// Hari praktik yang unik dari daftar jadwal, urut Senin sampai Minggu
export function practiceDays(schedules) {
  const used = new Set(schedules.map((s) => s.day_of_week));
  return DAYS.filter((day) => used.has(day.value));
}
