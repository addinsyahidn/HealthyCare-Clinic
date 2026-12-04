import { Outlet } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import "../styles/doctor.css";

// Menu ditambah seiring halaman dokter dibuat
const links = [{ to: "/doctor", label: "Antrean", end: true }];

export default function DoctorLayout() {
  return (
    <div className="doctor-layout">
      <Navbar links={links} />
      <main className="doctor-content">
        <Outlet />
      </main>
    </div>
  );
}
