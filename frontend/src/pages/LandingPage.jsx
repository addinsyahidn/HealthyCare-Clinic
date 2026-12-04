import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Menu, X } from "lucide-react";
import ClinicLandingSections from "../components/ClinicLandingSections.jsx";
import { clearSession, getSession, roleHome } from "../utils/auth.js";
import "../styles/landing.css";

function PublicLanding({ initialSession }) {
  const navigate = useNavigate();
  const [session, setSession] = useState(initialSession);
  const [menuOpen, setMenuOpen] = useState(false);

  function handleLogout() {
    clearSession();
    setSession(null);
    setMenuOpen(false);
  }

  function handleBook(doctor) {
    const target = doctor
      ? `/user/appointments/new?doctor=${doctor.id}`
      : "/user/appointments/new";
    if (!session) {
      navigate("/login", { state: { from: target } });
      return;
    }
    navigate(target);
  }

  return (
    <div className="landing-page">
      <header className="landing-header">
        <nav className="landing-nav">
          <a href="#home" className="landing-brand">
            HealthyCare <span>Clinic</span>
          </a>

          <button
            type="button"
            className="landing-toggle"
            aria-label={menuOpen ? "Tutup menu" : "Buka menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>

          <div className={`landing-menu ${menuOpen ? "open" : ""}`}>
            <a href="#home" className="landing-menu-link" onClick={() => setMenuOpen(false)}>
              Beranda
            </a>
            <a href="#layanan" className="landing-menu-link" onClick={() => setMenuOpen(false)}>
              Layanan
            </a>
            <a href="#dokter" className="landing-menu-link" onClick={() => setMenuOpen(false)}>
              Dokter
            </a>
            {session && (
              <>
                <Link
                  to="/user/appointments/new"
                  className="landing-menu-link"
                  onClick={() => setMenuOpen(false)}
                >
                  Buat Janji
                </Link>
                <Link
                  to="/user/appointments"
                  className="landing-menu-link"
                  onClick={() => setMenuOpen(false)}
                >
                  Riwayat
                </Link>
              </>
            )}
            <a href="#kontak" className="landing-menu-link" onClick={() => setMenuOpen(false)}>
              Kontak
            </a>
            <a href="#faq" className="landing-menu-link" onClick={() => setMenuOpen(false)}>
              FAQ
            </a>

            <div className="landing-auth-actions">
              {session ? (
                <>
                  <span className="text-sm text-slate-500">{session.user.name}</span>
                  <button type="button" onClick={handleLogout} className="btn btn-red">
                    Keluar
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="btn btn-outline">
                    Masuk
                  </Link>
                  <Link to="/register" className="btn">
                    Daftar
                  </Link>
                </>
              )}
            </div>
          </div>
        </nav>
      </header>

      <main>
        <ClinicLandingSections
          greeting={session ? `Selamat datang kembali, ${session.user.name}.` : undefined}
          onBook={handleBook}
        />
      </main>
    </div>
  );
}

export default function LandingPage() {
  const session = getSession();

  // Dokter dan admin tidak boleh membuka landing page saat sudah login
  if (session && session.user.role !== "patient") {
    return <Navigate to={roleHome(session.user.role)} replace />;
  }

  return <PublicLanding initialSession={session} />;
}
