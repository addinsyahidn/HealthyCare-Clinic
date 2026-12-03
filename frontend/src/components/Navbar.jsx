import { NavLink, useNavigate } from "react-router-dom";
import { clearSession, getSession, roleLogin } from "../utils/auth.js";
import "../styles/layout.css";

// Navbar atas, dipakai oleh tampilan dokter dan pasien
// links: [{ to: "/user", label: "Beranda", end: true }]
export default function Navbar({ links }) {
  const navigate = useNavigate();
  const session = getSession();

  function handleLogout() {
    const loginPath = roleLogin(session?.user.role);
    clearSession();
    navigate(loginPath, { replace: true });
  }

  return (
    <header className="navbar">
      <nav className="navbar-inner">
        <div className="navbar-brand">
          HealthyCare <span>Clinic</span>
        </div>

        <div className="navbar-links">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className="navbar-link">
              {link.label}
            </NavLink>
          ))}
          <span className="navbar-user">{session?.user.name}</span>
          <button type="button" onClick={handleLogout} className="navbar-logout">
            Keluar
          </button>
        </div>
      </nav>
    </header>
  );
}
