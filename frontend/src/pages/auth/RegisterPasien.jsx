import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { LoaderCircle } from "lucide-react";
import AuthField from "./AuthField.jsx";
import { apiFetch } from "../../utils/api.js";
import { getSession, roleHome } from "../../utils/auth.js";
import {
  validateName,
  validateEmail,
  validatePhone,
  validatePassword,
} from "../../utils/validators.js";
import "../../styles/auth.css";

// Kolom form dan fungsi validasinya
const fields = [
  { name: "full_name", label: "Nama Lengkap", type: "text", placeholder: "Masukkan nama lengkap", autoComplete: "name" },
  { name: "email", label: "Email", type: "email", placeholder: "nama@email.com", autoComplete: "email" },
  { name: "phone", label: "Nomor Telepon", type: "tel", placeholder: "Contoh: 081234567890", autoComplete: "tel" },
  { name: "password", label: "Password", type: "password", placeholder: "Minimal 8 karakter", autoComplete: "new-password" },
];

const validators = {
  full_name: validateName,
  email: validateEmail,
  phone: validatePhone,
  password: validatePassword,
};

export default function RegisterPasien() {
  const navigate = useNavigate();

  const [form, setForm] = useState({ full_name: "", email: "", phone: "", password: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  // Sudah login: tidak perlu mendaftar lagi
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

  // Periksa kolom saat pindah ke kolom lain, hanya jika sudah ada isinya
  function handleBlur(e) {
    const { name, value } = e.target;
    if (value.trim() !== "") {
      setErrors((prev) => ({ ...prev, [name]: validators[name](value) }));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();

    // Periksa semua kolom sekaligus
    const newErrors = {};
    for (const name of Object.keys(validators)) {
      const message = validators[name](form[name]);
      if (message) newErrors[name] = message;
    }
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    try {
      setLoading(true);
      setServerError("");

      await apiFetch("/auth/register", { method: "POST", body: form });

      // Berhasil: pindah ke halaman login dengan pesan sukses
      navigate("/login", { replace: true, state: { registered: true } });
    } catch (error) {
      // Error per kolom dari backend (misalnya email sudah terdaftar)
      if (Object.keys(error.errors).length > 0) {
        setErrors(error.errors);
      } else {
        setServerError(error.message);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <h1 className="auth-title">Daftar Pasien</h1>
          <p className="auth-subtitle">Buat akun untuk membuat janji temu dengan dokter kami.</p>
        </div>

        {serverError && <div className="alert alert-error">{serverError}</div>}

        <form onSubmit={handleSubmit} noValidate>
          {fields.map((field) => (
            <AuthField
              key={field.name}
              {...field}
              value={form[field.name]}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors[field.name]}
            />
          ))}

          <button type="submit" disabled={loading} className="auth-button">
            {loading ? <LoaderCircle className="animate-spin mx-auto" /> : "Daftar"}
          </button>
        </form>

        <p className="auth-footer">
          Sudah punya akun?{" "}
          <Link to="/login" className="auth-link">
            Masuk
          </Link>
        </p>
      </div>
    </div>
  );
}
