import { PAYMENT_STATUS_LABELS } from "../utils/labels.js";
import "../styles/layout.css";

// Janji dengan status ini masih bisa dibayar
const PAYABLE = ["scheduled", "confirmed", "completed"];

// Lencana pembayaran. Janji aktif tanpa pembayaran tampil "Belum dibayar";
// janji yang batal atau tidak hadir tanpa pembayaran tidak menampilkan apa pun.
export default function PaymentBadge({ paymentStatus, appointmentStatus }) {
  if (!paymentStatus) {
    if (!PAYABLE.includes(appointmentStatus)) return null;
    return <span className="badge payment-unpaid">Belum dibayar</span>;
  }

  return (
    <span className={`badge payment-${paymentStatus}`}>
      {PAYMENT_STATUS_LABELS[paymentStatus] ?? paymentStatus}
    </span>
  );
}
