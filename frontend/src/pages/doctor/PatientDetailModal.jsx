import Modal from "../../components/Modal.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import { formatDate, formatDateTime } from "../../utils/format.js";

// Rincian satu janji beserta data pasien. Ditutup dengan tombol, klik area gelap, atau Esc.
export default function PatientDetailModal({ appointment, onClose }) {
  const rows = [
    ["Nama pasien", appointment.patient_name],
    ["Telepon", appointment.patient_phone],
    ["Jadwal", `${formatDate(appointment.visit_date)}, pukul ${appointment.visit_time} WIB`],
    ["Dibuat pada", formatDateTime(appointment.created_at)],
  ];

  return (
    <Modal
      title="Detail Janji"
      headerExtra={<StatusBadge status={appointment.status} />}
      onClose={onClose}
    >
      <dl className="mt-4 flex flex-col gap-3 text-sm">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-slate-500">{label}</dt>
            <dd className="font-medium text-slate-800">{value}</dd>
          </div>
        ))}
        <div>
          <dt className="text-xs text-slate-500">Keluhan</dt>
          <dd className="font-medium text-slate-800 whitespace-pre-wrap wrap-break-word">{appointment.complaint}</dd>
        </div>
        {appointment.status === "cancelled" && appointment.cancellation_reason && (
          <div>
            <dt className="text-xs text-slate-500">Alasan pembatalan</dt>
            <dd className="font-medium text-slate-800">{appointment.cancellation_reason}</dd>
          </div>
        )}
      </dl>

      <button
        type="button"
        onClick={onClose}
        className="btn btn-outline w-full h-10 mt-6"
      >
        Tutup
      </button>
    </Modal>
  );
}
