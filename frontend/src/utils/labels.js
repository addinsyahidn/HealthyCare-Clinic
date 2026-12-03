// Nilai status di database memakai bahasa Inggris, tampilannya bahasa Indonesia

export const STATUS_LABELS = {
  scheduled: "Dijadwalkan",
  confirmed: "Dikonfirmasi",
  checked_in: "Sudah Check-in",
  completed: "Selesai",
  cancelled: "Dibatalkan",
  no_show: "Tidak Hadir",
};

// Pilihan untuk menu filter. Status check-in tidak dipakai di alur saat ini
// (dijadwalkan, dikonfirmasi, selesai), jadi tidak ditawarkan sebagai filter.
export const STATUS_OPTIONS = Object.entries(STATUS_LABELS).filter(([value]) => value !== "checked_in");

export function statusLabel(status) {
  return STATUS_LABELS[status] || status;
}

// Status dan metode pembayaran: di database bahasa Inggris, tampilannya bahasa Indonesia
export const PAYMENT_STATUS_LABELS = {
  pending: "Menunggu pembayaran",
  paid: "Lunas",
  failed: "Gagal",
  expired: "Kedaluwarsa",
  refunded: "Dikembalikan",
};

export const PAYMENT_METHOD_LABELS = {
  transfer: "Transfer Bank",
  qris: "QRIS",
  card: "Kartu",
  cash: "Tunai",
};
