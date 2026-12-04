import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar.jsx";
import "../styles/admin.css";

// Menu ditambah seiring halaman admin dibuat
const links = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/doctors", label: "Kelola Dokter" },
  { to: "/admin/appointments", label: "Janji Temu" },
  { to: "/admin/patients", label: "Pasien" },
];

export default function AdminLayout() {
  return (
    <div className="admin-layout">
      <Sidebar links={links} />
      <main className="admin-content">
        <Outlet />
      </main>
    </div>
  );
}
