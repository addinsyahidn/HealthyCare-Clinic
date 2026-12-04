// Aturan otomatis pembayaran ketika status janji berubah.
// Dipanggil di dalam transaksi yang sama dengan perubahan status janji.

// Janji dibatalkan: pembayaran yang sudah lunas dikembalikan,
// pembayaran yang masih menunggu (tunai) menjadi kedaluwarsa.
export async function settlePaymentsOnCancel(client, appointmentId) {
  await client.query(
    `UPDATE public.payments SET status = 'refunded', refunded_at = now()
     WHERE appointment_id = $1 AND status = 'paid'`,
    [appointmentId],
  );
  await expirePendingPayments(client, appointmentId);
}

// Pembayaran yang masih menunggu menjadi kedaluwarsa (janji dibatalkan atau pasien tidak hadir)
export async function expirePendingPayments(client, appointmentId) {
  await client.query(
    `UPDATE public.payments SET status = 'expired'
     WHERE appointment_id = $1 AND status = 'pending'`,
    [appointmentId],
  );
}
