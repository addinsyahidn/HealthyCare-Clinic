import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import DoctorPhoto from "../../components/DoctorPhoto.jsx";
import LoadingState from "../../components/LoadingState.jsx";
import PaymentBadge from "../../components/PaymentBadge.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import CancelModal from "./CancelModal.jsx";
import PaymentModal from "./PaymentModal.jsx";
import { apiFetch } from "../../utils/api.js";
import { clinicCurrentTimeString, clinicTodayString, formatDate, formatRupiah } from "../../utils/format.js";
import { PAYMENT_METHOD_LABELS, STATUS_OPTIONS } from "../../utils/labels.js";

// Janji bisa dibatalkan jika statusnya masih aktif dan waktunya belum lewat (WIB)
function canCancel(appointment) {
  const active = appointment.status === "scheduled" || appointment.status === "confirmed";
  const today = clinicTodayString();
  const upcoming =
    appointment.visit_date > today ||
    (appointment.visit_date === today && appointment.visit_time > clinicCurrentTimeString());
  return active && upcoming;
}

// Janji bisa dibayar jika statusnya aktif (atau sudah selesai) dan belum lunas
function canPay(appointment) {
  const payable = ["scheduled", "confirmed", "completed"].includes(appointment.status);
  return payable && appointment.payment_status !== "paid";
}

export default function AppointmentHistory() {
  const navigate = useNavigate();
  const location = useLocation();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [statusFilter, setStatusFilter] = useState("all");
  const [notice, setNotice] = useState(location.state?.message || "");

  // Pembatalan: janji yang dipilih, alasannya, dan statusnya
  const [target, setTarget] = useState(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const [cancelling, setCancelling] = useState(false);

  // Pembayaran: janji yang dipilih, metodenya, dan statusnya
  const [payTarget, setPayTarget] = useState(null);
  const [payMethod, setPayMethod] = useState("transfer");
  const [payError, setPayError] = useState("");
  const [paying, setPaying] = useState(false);

  // Ambil riwayat janji milik pasien
  useEffect(() => {
    let ignore = false;

    async function loadAppointments() {
      try {
        const result = await apiFetch("/appointments/me");
        if (!ignore) setAppointments(result.data);
      } catch (err) {
        if (!ignore) setError(err.message);
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadAppointments();
    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  function handleRetry() {
    setError("");
    setLoading(true);
    setReloadKey((key) => key + 1);
  }

  function openCancel(appointment) {
    setTarget(appointment);
    setReason("");
    setReasonError("");
    setNotice("");
  }

  function openPay(appointment) {
    setPayTarget(appointment);
    setPayMethod("transfer");
    setPayError("");
    setNotice("");
  }

  async function handlePay() {
    try {
      setPaying(true);
      setPayError("");

      const result = await apiFetch("/payments", {
        method: "POST",
        body: { appointment_id: Number(payTarget.id), method: payMethod },
      });

      // Perbarui lencana di daftar tanpa memuat ulang
      setAppointments((prev) =>
        prev.map((a) =>
          a.id === payTarget.id
            ? { ...a, payment_status: result.data.status, payment_method: result.data.method }
            : a,
        ),
      );
      setNotice(result.message);
      setPayTarget(null);
    } catch (err) {
      setPayError(err.errors?.method || err.message);
    } finally {
      setPaying(false);
    }
  }

  async function handleCancel() {
    if (reason.trim().length < 3) {
      return setReasonError("Alasan minimal 3 karakter.");
    }

    try {
      setCancelling(true);
      setReasonError("");

      const result = await apiFetch(`/appointments/${target.id}/cancel`, {
        method: "PATCH",
        body: { reason: reason.trim() },
      });

      setAppointments((prev) => prev.map((a) => (a.id === target.id ? result.data : a)));
      setNotice(result.message);
      setTarget(null);
    } catch (err) {
      setReasonError(err.errors.reason || err.message);
    } finally {
      setCancelling(false);
    }
  }

  const visible =
    statusFilter === "all" ? appointments : appointments.filter((a) => a.status === statusFilter);

  return (
    <div className="user-content">
      <div className="user-page-header">
        <div>
          <h1 className="user-title">Riwayat Janji Temu</h1>
          <p className="user-subtitle">Pantau status janji temu Anda.</p>
        </div>
        <button type="button" className="btn" onClick={() => navigate("/user/appointments/new")}>
          <Plus size={18} /> Buat Janji
        </button>
      </div>

      {notice && <div className="alert alert-success">{notice}</div>}

      <LoadingState
        loading={loading}
        error={error}
        empty={!loading && !error && appointments.length === 0}
        emptyText="Belum ada janji temu."
        loadingText="Mengambil riwayat janji..."
        onRetry={handleRetry}
      />

      {!loading && !error && appointments.length > 0 && (
        <>
          <div className="user-field max-w-xs">
            <label htmlFor="status-filter" className="label">Filter status</label>
            <select id="status-filter" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
              className="input">
              <option value="all">Semua status</option>
              {STATUS_OPTIONS.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>

          {visible.length === 0 && <p className="user-help">Tidak ada janji dengan status ini.</p>}

          <div className="user-appointment-list">
            {visible.map((appointment) => (
              <article key={appointment.id} className="user-appointment">
                <DoctorPhoto src={appointment.doctor_photo} alt={appointment.doctor_name}
                  className="user-appointment-photo" />

                <div className="user-appointment-body">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="user-appointment-name">{appointment.doctor_name}</h3>
                    <StatusBadge status={appointment.status} />
                    <PaymentBadge paymentStatus={appointment.payment_status} appointmentStatus={appointment.status} />
                  </div>
                  <p className="user-appointment-meta">Spesialis {appointment.specialization}</p>
                  <p className="user-appointment-time">
                    {formatDate(appointment.visit_date)}, pukul {appointment.visit_time} WIB
                  </p>
                  <p className="user-appointment-meta">Keluhan: {appointment.complaint}</p>
                  <p className="user-appointment-meta">
                    Biaya konsultasi {formatRupiah(appointment.consultation_fee)}
                    {appointment.payment_method ? ` (${PAYMENT_METHOD_LABELS[appointment.payment_method]})` : ""}
                  </p>
                  {appointment.status === "cancelled" && appointment.cancellation_reason && (
                    <p className="user-appointment-meta">
                      Alasan pembatalan: {appointment.cancellation_reason}
                    </p>
                  )}
                </div>

                <div className="user-appointment-actions">
                  {canPay(appointment) && (
                    <button type="button" className="btn btn-green"
                      onClick={() => openPay(appointment)}>
                      Bayar
                    </button>
                  )}
                  {canCancel(appointment) && (
                    <button type="button" className="btn btn-red"
                      onClick={() => openCancel(appointment)}>
                      Batalkan
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {payTarget && (
        <PaymentModal
          appointment={payTarget}
          method={payMethod}
          error={payError}
          loading={paying}
          onChange={(value) => {
            setPayMethod(value);
            setPayError("");
          }}
          onClose={() => setPayTarget(null)}
          onConfirm={handlePay}
        />
      )}

      {target && (
        <CancelModal
          appointment={target}
          reason={reason}
          error={reasonError}
          loading={cancelling}
          onChange={(value) => {
            setReason(value);
            setReasonError("");
          }}
          onClose={() => setTarget(null)}
          onConfirm={handleCancel}
        />
      )}
    </div>
  );
}
