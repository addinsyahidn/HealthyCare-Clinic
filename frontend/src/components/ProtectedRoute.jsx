import { Navigate } from "react-router-dom";
import { getSession, roleHome, roleLogin } from "../utils/auth.js";

// Pembungkus halaman yang hanya boleh dibuka oleh satu role.
// Penjaga sebenarnya tetap middleware authorize di backend.
export default function ProtectedRoute({ role, children }) {
  const session = getSession();

  // Belum login
  if (!session) return <Navigate to={roleLogin(role)} replace />;

  // Sudah login tapi role-nya salah: kembalikan ke halamannya sendiri
  if (session.user.role !== role) {
    return <Navigate to={roleHome(session.user.role)} replace />;
  }

  return children;
}
