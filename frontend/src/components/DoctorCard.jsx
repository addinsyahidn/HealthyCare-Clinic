import DoctorPhoto from "./DoctorPhoto.jsx";
import { practiceDays } from "../utils/days.js";
import { formatRupiah } from "../utils/format.js";
import "../styles/doctor-card.css";

// Kartu dokter: dipakai di beranda pasien (dan nanti di landing page)
export default function DoctorCard({ doctor, onDetail, onBook }) {
  const days = practiceDays(doctor.schedules)
    .map((day) => day.label)
    .join(", ");

  return (
    <article className="dcard">
      <DoctorPhoto src={doctor.photo_url} alt={doctor.full_name} className="dcard-photo" />
      <h3 className="dcard-name">{doctor.full_name}</h3>
      <p className="dcard-specialty">Spesialis {doctor.specialization}</p>
      <p className="dcard-meta">Praktik: {days || "-"}</p>
      <p className="dcard-meta">{formatRupiah(doctor.consultation_fee)}</p>

      <div className="dcard-actions">
        <button type="button" className="dcard-button dcard-button-outline" onClick={() => onDetail(doctor)}>
          Lihat Detail
        </button>
        <button type="button" className="dcard-button dcard-button-primary" onClick={() => onBook(doctor)}>
          Buat Janji
        </button>
      </div>
    </article>
  );
}
