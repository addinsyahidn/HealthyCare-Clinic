import { Outlet } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import "../styles/user.css";

// Menu halaman pasien
const links = [
  { to: "/user", label: "Beranda", end: true },
  { to: "/user/appointments/new", label: "Buat Janji" },
  { to: "/user/appointments", label: "Riwayat", end: true },
];

export default function UserLayout() {
  return (
    <div className="user-layout">
      <Navbar links={links} />
      <main>
        <Outlet />
      </main>
    </div>
  );
}
