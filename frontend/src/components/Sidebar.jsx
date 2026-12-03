import { NavLink, useNavigate } from "react-router-dom";
import { clearSession, getSession, roleLogin } from "../utils/auth.js";
import "../styles/layout.css";

// Sidebar samping, dipakai oleh tampilan admin
// links: [{ to: "/admin", label: "Dashboard", end: true }]
export default function Sidebar({ links }) {
  const navigate = useNavigate();
  const session = getSession();

  function handleLogout() {
    const loginPath = roleLogin(session?.user.role);
    clearSession();
    navigate(loginPath, { replace: true });
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        HealthyCare <span>Clinic</span>
      </div>

      <nav className="sidebar-nav">
        {links.map((link) => (
          <NavLink key={link.to} to={link.to} end={link.end} className="sidebar-link">
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <p className="sidebar-user">{session?.user.name}</p>
        <button type="button" onClick={handleLogout} className="sidebar-logout">
          Keluar
        </button>
      </div>
    </aside>
  );
}
