import { useEffect, useRef } from "react";
import { GraduationCap } from "lucide-react";
import DoctorPhoto from "./DoctorPhoto.jsx";
import { dayLabel, practiceDays } from "../utils/days.js";
import { formatRupiah } from "../utils/format.js";
import "../styles/doctor-card.css";

// Jendela detail dokter. Ditutup dengan tombol, klik area gelap, atau tombol Esc.
export default function DoctorDetailModal({ doctor, onClose, onBook }) {
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    function handleKey(e) {
      if (e.key === "Escape") onCloseRef.current?.();
    }

    document.addEventListener("keydown", handleKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden"; // halaman di belakang tidak ikut menggulir

    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const days = practiceDays(doctor.schedules);

  return (
    <div
      className="dmodal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCloseRef.current?.();
      }}
    >
      <div className="dmodal-box" role="dialog" aria-modal="true" aria-label={`Detail ${doctor.full_name}`}>
        <button type="button" className="dmodal-close" onClick={onClose} aria-label="Tutup">
          &times;
        </button>

        <div className="dmodal-scroll">
          <div className="dmodal-header">
            <p className="dmodal-eyebrow">Profil Dokter</p>
          </div>

          <div className="dmodal-body">
            <div className="dmodal-profile">
              <DoctorPhoto src={doctor.photo_url} alt={doctor.full_name} className="dmodal-photo" />
              <div>
                <h2 className="dmodal-name">{doctor.full_name}</h2>
                <span className="dmodal-badge">Spesialis {doctor.specialization}</span>
              </div>
            </div>

            <div className="dmodal-stats">
              <div className="dmodal-stat">
                <p className="dmodal-stat-value">{doctor.experience_years}</p>
                <p className="dmodal-stat-label">Tahun pengalaman</p>
              </div>
              <div className="dmodal-stat dmodal-stat-green">
                <p className="dmodal-stat-value">{days.length}</p>
                <p className="dmodal-stat-label">Hari praktik</p>
              </div>
              <div className="dmodal-stat">
                <p className="dmodal-stat-value dmodal-stat-small">{formatRupiah(doctor.consultation_fee)}</p>
                <p className="dmodal-stat-label">Tarif konsultasi</p>
              </div>
            </div>

            <div className="dmodal-education">
              <GraduationCap size={24} className="text-brand shrink-0" aria-hidden="true" />
              <div>
                <p className="dmodal-label">Pendidikan</p>
                <p className="dmodal-education-value">{doctor.education}</p>
              </div>
            </div>

            <div className="dmodal-section">
              <h4>Tentang</h4>
              <p className="dmodal-text">{doctor.about}</p>
            </div>

            <div className="dmodal-section">
              <h4>Bidang penanganan</h4>
              <div className="dmodal-chips">
                {doctor.expertise.map((item) => (
                  <span key={item} className="dmodal-chip">
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div className="dmodal-section">
              <h4>Jadwal praktik</h4>
              <ul className="dmodal-schedule">
                {doctor.schedules.map((s) => (
                  <li key={`${s.day_of_week}-${s.start_time}`}>
                    <span>{dayLabel(s.day_of_week)}</span>
                    <span>
                      {s.start_time} - {s.end_time} WIB
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="dmodal-actions">
              <button type="button" className="dmodal-cta" onClick={() => onBook(doctor)}>
                Buat Janji
              </button>
              <button type="button" className="dmodal-cancel" onClick={onClose}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
