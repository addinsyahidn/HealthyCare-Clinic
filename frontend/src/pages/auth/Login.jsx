import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { LoaderCircle } from "lucide-react";
import AuthField from "./AuthField.jsx";
import { apiFetch } from "../../utils/api.js";
import { getSession, saveSession, roleHome } from "../../utils/auth.js";
import "../../styles/auth.css";

// Tampilan tiap portal. Kuncinya sama dengan role di backend.
const PORTALS = {
  patient: {
    title: "Masuk Pasien",
    subtitle: "Masuk untuk membuat janji temu dengan dokter kami.",
    pageClass: "",
    showRegister: true,
  },
  doctor: {
    title: "Portal Dokter",
    subtitle: "Masuk untuk melihat antrean pasien Anda.",
    pageClass: "auth-page-doctor",
    showRegister: false, // akun dokter dibuat oleh admin
  },
  admin: {
    title: "Portal Admin",
    subtitle: "Khusus pengelola HealthyCare Clinic.",
    pageClass: "auth-page-admin",
    showRegister: false,
  },
};

export default function Login({ portal = "patient" }) {
  const navigate = useNavigate();
  const location = useLocation();
  const config = PORTALS[portal];

  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  // Sudah login: langsung arahkan ke halaman sesuai role
  const session = getSession();
  if (session) {
    return <Navigate to={roleHome(session.user.role)} replace />;
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
    setServerError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();

    // Validasi sederhana: kedua kolom wajib diisi
    const newErrors = {};
    if (form.email.trim() === "") newErrors.email = "Email wajib diisi.";
    if (form.password === "") newErrors.password = "Password wajib diisi.";
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    try {
      setLoading(true);
      setServerError("");

      // portal menentukan role akun yang boleh masuk lewat halaman ini
      const result = await apiFetch("/auth/login", {
        method: "POST",
        body: { email: form.email.trim(), password: form.password, portal },
      });

      saveSession(result.token, result.data);
      const from = result.data.role === "patient" && location.state?.from;
      navigate(from || roleHome(result.data.role), { replace: true });
    } catch (error) {
      setServerError(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={`auth-page ${config.pageClass}`}>
      <div className="auth-card">
        <div className="auth-header">
          <h1 className="auth-title">{config.title}</h1>
          <p className="auth-subtitle">{config.subtitle}</p>
        </div>

        {location.state?.registered && (
          <div className="alert alert-success">
            Pendaftaran berhasil. Silakan masuk.
          </div>
        )}
        {serverError && <div className="alert alert-error">{serverError}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <AuthField
            label="Email"
            name="email"
            type="email"
            placeholder="nama@email.com"
            autoComplete="email"
            value={form.email}
            onChange={handleChange}
            error={errors.email}
          />
          <AuthField
            label="Password"
            name="password"
            type="password"
            placeholder="Masukkan password"
            autoComplete="current-password"
            value={form.password}
            onChange={handleChange}
            error={errors.password}
          />

          <button type="submit" disabled={loading} className="auth-button">
            {loading ? <LoaderCircle className="animate-spin mx-auto" /> : "Masuk"}
          </button>
        </form>

        {config.showRegister && (
          <p className="auth-footer">
            Belum punya akun?{" "}
            <Link to="/register" className="auth-link">
              Daftar sebagai pasien
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
