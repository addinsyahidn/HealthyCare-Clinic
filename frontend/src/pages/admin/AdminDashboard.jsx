import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import LoadingState from "../../components/LoadingState.jsx";
import { apiFetch } from "../../utils/api.js";
import { getSession } from "../../utils/auth.js";
import { clinicTodayString, formatRupiah } from "../../utils/format.js";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const session = getSession();

  const [state, setState] = useState({ summary: null, error: "" });
  const [reloadKey, setReloadKey] = useState(0);

  // Ambil angka ringkasan
  useEffect(() => {
    let ignore = false;

    apiFetch("/admin/summary")
      .then((result) => {
        if (!ignore) setState({ summary: result.data, error: "" });
      })
      .catch((err) => {
        if (!ignore) setState({ summary: null, error: err.message });
      });

    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  function handleRetry() {
    setState({ summary: null, error: "" });
    setReloadKey((key) => key + 1);
  }

  const { summary, error } = state;
  const loading = !summary && !error;

  // Tiap kartu membuka halaman yang relevan
  const cards = summary
    ? [
        { label: "Dokter aktif", value: summary.active_doctors, to: "/admin/doctors" },
        { label: "Pasien terdaftar", value: summary.patients, to: "/admin/patients" },
        { label: "Janji hari ini", value: summary.appointments_today, to: `/admin/appointments?date=${clinicTodayString()}` },
        { label: "Pendapatan bulan ini", value: formatRupiah(summary.revenue_month), to: "/admin/appointments?payment=paid" },
        { label: "Tunai menunggu pembayaran", value: summary.pending_cash, to: "/admin/appointments?payment=pending" },
      ]
    : [];

  return (
    <div>
      <h1 className="admin-title">Dashboard Admin</h1>
      <p className="admin-subtitle mb-6">Selamat datang, {session?.user.name}.</p>

      <LoadingState loading={loading} error={error} loadingText="Mengambil ringkasan..." onRetry={handleRetry} />

      {summary && (
        <div className="admin-stat-grid">
          {cards.map((card) => (
            <button key={card.label} type="button" className="stat-card admin-stat" onClick={() => navigate(card.to)}>
              <p className="stat-value">{card.value}</p>
              <p className="stat-label">{card.label}</p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
