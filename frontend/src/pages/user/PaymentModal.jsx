import { LoaderCircle } from "lucide-react";
import Modal from "../../components/Modal.jsx";
import { formatDate, formatRupiah } from "../../utils/format.js";
import { PAYMENT_METHOD_LABELS } from "../../utils/labels.js";

// Pilihan metode beserta keterangannya (semuanya simulasi)
const METHODS = [
  { value: "transfer", hint: "Transfer ke rekening klinik" },
  { value: "qris", hint: "Pindai kode QR" },
  { value: "card", hint: "Kartu debit atau kredit" },
  { value: "cash", hint: "Bayar langsung di kasir klinik" },
];

// Formulir pembayaran: pilih metode, lalu bayar
export default function PaymentModal({ appointment, method, error, loading, onChange, onClose, onConfirm }) {
  return (
    <Modal title="Pembayaran" onClose={onClose}>
      <p className="text-sm text-slate-600 mt-2 text-center">
        {appointment.doctor_name}, {formatDate(appointment.visit_date)} pukul {appointment.visit_time} WIB
      </p>

      <div className="mt-4 rounded-lg bg-sky-50 px-4 py-3 text-center">
        <p className="text-xs text-slate-500">Total pembayaran</p>
        <p className="text-2xl font-bold text-brand">{formatRupiah(appointment.consultation_fee)}</p>
      </div>

      <fieldset className="mt-4 flex flex-col gap-2">
        <legend className="label">Metode pembayaran</legend>
        {METHODS.map((item) => (
          <div
            key={item.value}
            className={`flex items-start gap-3 rounded-lg border px-3 py-2.5 ${
              method === item.value ? "border-brand bg-sky-50" : "border-slate-300"
            }`}
          >
            <input
              id={`method-${item.value}`}
              type="radio"
              name="method"
              value={item.value}
              checked={method === item.value}
              onChange={() => onChange(item.value)}
              className="mt-1"
            />
            <div>
              <label htmlFor={`method-${item.value}`} className="text-sm font-medium text-slate-800 cursor-pointer">
                {PAYMENT_METHOD_LABELS[item.value]}
              </label>
              <p className="text-xs text-slate-500">{item.hint}</p>
            </div>
          </div>
        ))}
      </fieldset>

      <p className="text-xs text-slate-500 mt-3">Ini simulasi: tidak ada uang sungguhan yang diproses.</p>
      {error && <p className="text-xs text-red-600 mt-1.5">{error}</p>}

      <div className="modal-actions">
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          className="btn btn-outline flex-1 h-10"
        >
          Kembali
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className="btn btn-green flex-1 h-10"
        >
          {loading ? (
            <LoaderCircle className="animate-spin" size={20} />
          ) : method === "cash" ? (
            "Catat Tunai"
          ) : (
            "Bayar Sekarang"
          )}
        </button>
      </div>
    </Modal>
  );
}
