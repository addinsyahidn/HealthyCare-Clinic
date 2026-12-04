import { useCallback, useEffect, useState } from "react";
import { CalendarCheck, Clock, Phone, Plus } from "lucide-react";
import DoctorCard from "./DoctorCard.jsx";
import DoctorDetailModal from "./DoctorDetailModal.jsx";
import LoadingState from "./LoadingState.jsx";
import { apiFetch } from "../utils/api.js";
import "../styles/landing.css";

import thtIcon from "../assets/services/spesialis-tht.png";
import anakIcon from "../assets/services/spesialis-anak.png";
import kandunganIcon from "../assets/services/spesialis-kandungan.png";
import mataIcon from "../assets/services/spesialis-mata.png";
import kulitIcon from "../assets/services/spesialis-kulit.png";
import penyakitDalamIcon from "../assets/services/spesialis-penyakit-dalam.png";

const SERVICES = [
  {
    title: "Spesialis THT",
    keyword: "THT",
    icon: thtIcon,
    alt: "Logo Spesialis THT",
    tone: "sky",
    description:
      "Penanganan gangguan kesehatan pada organ telinga, hidung, tenggorokan, serta struktur kepala dan leher secara profesional.",
  },
  {
    title: "Spesialis Anak",
    keyword: "Anak",
    icon: anakIcon,
    alt: "Logo Spesialis Anak",
    tone: "green",
    description:
      "Pelayanan imunisasi tumbuh kembang, penanganan infeksi klinis, dan pengobatan medis intensif khusus anak.",
  },
  {
    title: "Spesialis Kandungan",
    keyword: "Kandungan",
    icon: kandunganIcon,
    alt: "Logo Spesialis Kandungan",
    tone: "sky",
    description:
      "Pemeriksaan masa kehamilan berkala, fasilitas USG kandungan, serta konsultasi kesehatan reproduksi wanita.",
  },
  {
    title: "Spesialis Mata",
    keyword: "Mata",
    icon: mataIcon,
    alt: "Logo Spesialis Mata",
    tone: "green",
    description:
      "Pemeriksaan komprehensif refraksi mata, deteksi gangguan fungsi penglihatan, dan pembuatan resep kacamata medis.",
  },
  {
    title: "Spesialis Kulit",
    keyword: "Kulit",
    icon: kulitIcon,
    alt: "Logo Spesialis Kulit",
    tone: "sky",
    description:
      "Penanganan berbagai penyakit kulit alergi, infeksi, pengobatan jerawat klinis, serta konsultasi kesehatan estetika.",
  },
  {
    title: "Spesialis Penyakit Dalam",
    keyword: "Penyakit Dalam",
    icon: penyakitDalamIcon,
    alt: "Logo Spesialis Penyakit Dalam",
    tone: "green",
    description:
      "Layanan diagnosis, pengobatan medis, dan konsultasi mendalam untuk berbagai keluhan gangguan fungsi organ dalam tubuh.",
  },
];

const FAQS = [
  {
    question: "Bagaimana cara membuat janji temu dengan dokter?",
    answer:
      "Masuk atau daftar sebagai pasien, pilih dokter dan tanggal kunjungan, lalu tentukan jam yang tersedia serta tuliskan keluhan Anda.",
  },
  {
    question: "Apa saja jam operasional klinik?",
    answer:
      "Klinik buka Senin sampai Sabtu, pukul 08.00 - 17.00. Jadwal praktik tiap dokter berbeda, silakan cek di bagian Dokter Kami.",
  },
  {
    question: "Apakah saya bisa konsultasi tanpa janji terlebih dahulu?",
    answer:
      "Bisa, namun pasien dengan janji temu akan diprioritaskan. Kami menyarankan membuat janji agar tidak menunggu terlalu lama.",
  },
  {
    question: "Apakah klinik menerima pasien BPJS atau asuransi?",
    answer:
      "Silakan hubungi bagian kontak kami untuk informasi terbaru mengenai BPJS dan asuransi swasta yang bekerja sama dengan klinik.",
  },
  {
    question: "Apa yang harus saya bawa saat datang ke klinik?",
    answer:
      "Bawa kartu identitas, kartu BPJS/asuransi (jika ada), serta hasil pemeriksaan atau resep sebelumnya yang berkaitan dengan keluhan Anda.",
  },
];

// Konten beranda klinik: dipakai bersama oleh LandingPage publik dan halaman pasien (/user).
export default function ClinicLandingSections({ greeting, onBook }) {
  const [doctors, setDoctors] = useState([]);
  const [specializations, setSpecializations] = useState([]);
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let ignore = false;

    async function loadData() {
      try {
        const [doctorResult, specResult] = await Promise.all([
          apiFetch("/doctors"),
          apiFetch("/specializations"),
        ]);
        if (ignore) return;

        setDoctors(doctorResult.data);
        setSpecializations(specResult.data);
      } catch (err) {
        if (!ignore) setError(err.message);
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadData();
    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  const handleRetry = useCallback(() => {
    setError("");
    setLoading(true);
    setReloadKey((key) => key + 1);
  }, []);

  const handleCloseModal = useCallback(() => {
    setSelected(null);
  }, []);

  function handleServiceSearch(keyword) {
    const match = specializations.find((s) =>
      s.name.toLowerCase().includes(keyword.toLowerCase()),
    );
    if (match && doctors.some((d) => String(d.specialization_id) === String(match.id))) {
      setFilter(String(match.id));
    } else {
      setFilter("all");
    }
    document.getElementById("dokter")?.scrollIntoView({ behavior: "smooth" });
  }

  const filterOptions = specializations.filter((s) =>
    doctors.some((d) => String(d.specialization_id) === String(s.id)),
  );
  const visibleDoctors =
    filter === "all" ? doctors : doctors.filter((d) => String(d.specialization_id) === filter);

  return (
    <>
      <section id="home" className="landing-hero">
        <div className="landing-hero-content">
          {greeting && (
            <p className="text-sm font-medium text-sky-100 mb-3">{greeting}</p>
          )}
          <h1>Solusi Kesehatan Terpercaya untuk Keluarga Anda</h1>
          <p>
            HealthyCare Clinic berkomitmen memberikan pelayanan medis terbaik dengan tenaga
            profesional, fasilitas modern, dan pelayanan yang ramah.
          </p>
          <div className="landing-hero-actions">
            <button type="button" className="landing-cta" onClick={() => onBook(null)}>
              Buat Janji Temu
            </button>
            <a href="#dokter" className="landing-cta-secondary">
              Lihat Dokter Kami
            </a>
          </div>
        </div>
      </section>

      <section id="layanan" className="landing-section">
        <div className="landing-section-header">
          <h2>Layanan Kami</h2>
          <p>
            Klik salah satu layanan untuk langsung memfilter dan menampilkan dokter spesialis yang
            Anda butuhkan.
          </p>
        </div>

        <div className="landing-service-grid">
          {SERVICES.map((service) => (
            <article key={service.title} className="landing-service-card">
              <div
                className={`landing-service-icon ${
                  service.tone === "sky"
                    ? "landing-service-icon-sky"
                    : "landing-service-icon-green"
                }`}
              >
                <img src={service.icon} alt={service.alt} />
              </div>
              <h3>{service.title}</h3>
              <p>{service.description}</p>
              <button
                type="button"
                className="btn"
                onClick={() => handleServiceSearch(service.keyword)}
              >
                Cari Dokter
              </button>
            </article>
          ))}
        </div>
      </section>

      <section id="dokter" className="landing-section">
        <div className="landing-section-header">
          <h2>Dokter Kami</h2>
          <p>Pilih spesialisasi atau lihat profil lengkap dokter sebelum membuat janji.</p>
        </div>

        <LoadingState
          loading={loading}
          error={error}
          empty={!loading && !error && doctors.length === 0}
          emptyText="Belum ada dokter yang tersedia."
          loadingText="Mengambil data dokter..."
          onRetry={handleRetry}
        />

        {!loading && !error && doctors.length > 0 && (
          <>
            <div className="landing-filter-bar" role="group" aria-label="Filter spesialisasi">
              <button
                type="button"
                className={`landing-filter-btn ${filter === "all" ? "landing-filter-btn-active" : ""}`}
                onClick={() => setFilter("all")}
              >
                Semua
              </button>
              {filterOptions.map((spec) => (
                <button
                  key={spec.id}
                  type="button"
                  className={`landing-filter-btn ${filter === String(spec.id) ? "landing-filter-btn-active" : ""}`}
                  onClick={() => setFilter(String(spec.id))}
                >
                  {spec.name}
                </button>
              ))}
            </div>

            <div className="landing-doctor-grid">
              {visibleDoctors.map((doctor) => (
                <DoctorCard
                  key={doctor.id}
                  doctor={doctor}
                  onDetail={setSelected}
                  onBook={onBook}
                />
              ))}
            </div>
          </>
        )}
      </section>

      <section id="kontak" className="landing-section">
        <div className="landing-section-header">
          <h2>Jam Layanan &amp; Kontak</h2>
          <p>Kunjungi kami atau hubungi tim HealthyCare Clinic kapan saja selama jam layanan.</p>
        </div>

        <div className="landing-contact-grid">
          <div className="landing-info-card">
            <div className="landing-info-icon landing-info-icon-sky">
              <Clock size={30} aria-hidden="true" />
            </div>
            <h3>Jam Layanan</h3>
            <ul className="landing-hours-list">
              <li>
                <span>Senin - Jumat</span>
                <span className="landing-hours-value">08.00 - 17.00</span>
              </li>
              <li>
                <span>Sabtu</span>
                <span className="landing-hours-value">08.00 - 17.00</span>
              </li>
              <li>
                <span>Minggu &amp; Hari Libur</span>
                <span className="landing-hours-closed">Tutup</span>
              </li>
            </ul>
            <p className="landing-hours-note">
              Jadwal praktik tiap dokter dapat berbeda, lihat bagian Dokter Kami.
            </p>
          </div>

          <div className="landing-info-card">
            <div className="landing-info-icon landing-info-icon-green">
              <Phone size={30} aria-hidden="true" />
            </div>
            <h3>Hubungi Kami</h3>
            <ul className="landing-contact-list">
              <li>
                <span className="landing-contact-label">Alamat</span>
                Jl. Kesehatan No. 123, Jakarta Selatan, 12560
              </li>
              <li>
                <span className="landing-contact-label">Telepon</span>
                <a href="tel:+6281234567890">+62 812-3456-7890</a>
              </li>
              <li>
                <span className="landing-contact-label">WhatsApp</span>
                <a href="https://wa.me/6281234567890" target="_blank" rel="noopener noreferrer">
                  Chat via WhatsApp
                </a>
              </li>
              <li>
                <span className="landing-contact-label">Email</span>
                <a href="mailto:info@healthycare.id">info@healthycare.id</a>
              </li>
            </ul>
          </div>

          <div className="landing-cta-card">
            <CalendarCheck size={36} className="mb-3" aria-hidden="true" />
            <h3>Ingin membuat janji temu?</h3>
            <p>
              Konsultasikan keluhan Anda kepada dokter terbaik kami agar mendapat penanganan yang
              tepat dan cepat.
            </p>
            <button type="button" className="landing-cta-card-btn" onClick={() => onBook(null)}>
              Buat Janji Temu
            </button>
          </div>
        </div>
      </section>

      <section id="faq" className="landing-faq">
        <div className="landing-section-header">
          <h2>Pertanyaan yang Sering Diajukan</h2>
          <p>Temukan jawaban atas pertanyaan umum seputar layanan HealthyCare Clinic.</p>
        </div>

        <div className="landing-faq-list">
          {FAQS.map((item) => (
            <details key={item.question} name="faq" className="landing-faq-item">
              <summary>
                <span>{item.question}</span>
                <Plus size={20} className="landing-faq-icon" aria-hidden="true" />
              </summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <p>&copy; {new Date().getFullYear()} HealthyCare Clinic. Semua hak dilindungi.</p>
        </div>
      </footer>

      {selected && (
        <DoctorDetailModal
          doctor={selected}
          onClose={handleCloseModal}
          onBook={onBook}
        />
      )}
    </>
  );
}
