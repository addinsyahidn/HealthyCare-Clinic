import { LoaderCircle } from "lucide-react";
import Modal from "../../components/Modal.jsx";
import { formatDate } from "../../utils/format.js";

// Jendela pembatalan oleh dokter: alasan wajib, dan akan dilihat pasien di riwayatnya
export default function CancelAppointmentModal({ appointment, reason, error, loading, onChange, onClose, onConfirm }) {
  return (
    <Modal title="Batalkan janji temu?" onClose={onClose}>
      <p className="text-sm text-slate-600 mt-2 text-center">
        {appointment.patient_name}, {formatDate(appointment.visit_date)} pukul {appointment.visit_time} WIB
      </p>

      <label htmlFor="doctor-cancel-reason" className="label mt-4">
        Alasan pembatalan
      </label>
      <textarea
        id="doctor-cancel-reason"
        rows="3"
        value={reason}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Contoh: dokter berhalangan hadir"
        className={`input ${error ? "input-error" : ""}`}
      />
      <p className="text-xs text-slate-500 mt-1.5">Alasan ini akan terlihat oleh pasien.</p>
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
          className="btn btn-red flex-1 h-10"
        >
          {loading ? <LoaderCircle className="animate-spin" size={20} /> : "Batalkan Janji"}
        </button>
      </div>
    </Modal>
  );
}
