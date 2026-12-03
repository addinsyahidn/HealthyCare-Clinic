import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ConfirmModal from "../../components/ConfirmModal.jsx";
import LoadingState from "../../components/LoadingState.jsx";
import PaymentBadge from "../../components/PaymentBadge.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import CancelAppointmentModal from "./CancelAppointmentModal.jsx";
import PatientDetailModal from "./PatientDetailModal.jsx";
import { apiFetch } from "../../utils/api.js";
import { getSession } from "../../utils/auth.js";
import { addDays, clinicCurrentTimeString, clinicTodayString, formatDate, formatDateShort } from "../../utils/format.js";
import { STATUS_OPTIONS } from "../../utils/labels.js";

// Tombol aksi: label dan warna. Kuncinya sama dengan status tujuan di backend.
const ACTIONS = {
  confirmed: { label: "Konfirmasi", style: "btn-green" },
  completed: { label: "Selesai", style: "btn-green" },
  no_show: { label: "Tidak Hadir", style: "btn-outline" },
  cancelled: { label: "Batalkan", style: "btn-red" },
};

// Isi jendela konfirmasi untuk aksi yang tidak bisa dibatalkan
const CONFIRM_TEXT = {
  completed: {
    title: "Tandai janji selesai?",
    message: "Konsultasi dianggap sudah selesai.",
    confirmText: "Ya, tandai selesai",
  },
  no_show: {
    title: "Tandai pasien tidak hadir?",
    message: "Pasien dianggap tidak datang pada janji ini.",
    confirmText: "Ya, tandai tidak hadir",
  },
};

// Aksi yang valid untuk satu janji. Aturannya sama dengan backend,
// yang tetap memeriksa ulang setiap permintaan.
function availableActions(appointment) {
  const today = clinicTodayString();
  const started =
    appointment.visit_date < today ||
    (appointment.visit_date === today && appointment.visit_time <= clinicCurrentTimeString());
  const notPast = appointment.visit_date >= today;

  const actions = [];
  if (appointment.status === "scheduled") {
    if (notPast) actions.push("confirmed");
    if (started) actions.push("no_show");
    if (notPast) actions.push("cancelled");
  }
  if (appointment.status === "confirmed") {
    if (started) actions.push("completed", "no_show");
    if (notPast) actions.push("cancelled");
  }
  return actions;
}

export default function DoctorHome() {
  const session = getSession();

  const [date, setDate] = useState(clinicTodayString());
  const [statusFilter, setStatusFilter] = useState("all");
  const [reloadKey, setReloadKey] = useState(0); // dinaikkan untuk memuat ulang data

  // Hasil terakhir beserta kunci permintaannya, supaya "sedang memuat" bisa
  // diturunkan tanpa mengubah state di dalam efek
  const [data, setData] = useState({ key: "", appointments: [], summary: null, error: "" });

  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [detail, setDetail] = useState(null); // janji yang detailnya dibuka
  const [confirming, setConfirming] = useState(null); // { appointment, status } menunggu konfirmasi
  const [cancelTarget, setCancelTarget] = useState(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const [saving, setSaving] = useState(false);

  const queryKey = `${date}|${statusFilter}|${reloadKey}`;

  // Ambil antrean pada tanggal terpilih (atau semua tanggal jika date kosong), dan angka ringkasan
  useEffect(() => {
    let ignore = false;
    const params = new URLSearchParams();
    if (date) params.set("date", date);
    if (statusFilter !== "all") params.set("status", statusFilter);

    Promise.all([
      apiFetch(`/doctor-appointments?${params}`),
      apiFetch("/doctor-appointments/summary"),
    ])
      .then(([list, summary]) => {
        if (!ignore) setData({ key: queryKey, appointments: list.data, summary: summary.data, error: "" });
      })
      .catch((err) => {
        if (!ignore) setData({ key: queryKey, appointments: [], summary: null, error: err.message });
      });

    return () => {
      ignore = true;
    };
  }, [date, statusFilter, queryKey]);

  const ready = data.key === queryKey;
  const loading = !ready;
  const error = ready ? data.error : "";
  const appointments = ready ? data.appointments : [];

  function reload() {
    setReloadKey((key) => key + 1);
  }

  // Mengubah status janji, lalu memuat ulang antrean dan ringkasan
  async function changeStatus(appointment, status, reasonText) {
    try {
      setSaving(true);
      setActionError("");
      setNotice("");

      const body = { status };
      if (reasonText) body.reason = reasonText;

      const result = await apiFetch(`/doctor-appointments/${appointment.id}/status`, {
        method: "PATCH",
        body,
      });

      setNotice(result.message);
      reload();
      return true;
    } catch (err) {
      setActionError(err.errors?.reason || err.message);
      return false;
    } finally {
      setSaving(false);
    }
  }

  function handleAction(appointment, status) {
    setNotice("");
    setActionError("");

    if (status === "confirmed") {
      changeStatus(appointment, status);
    } else if (status === "cancelled") {
      setCancelTarget(appointment);
      setReason("");
      setReasonError("");
    } else {
      setConfirming({ appointment, status });
    }
  }

  async function handleConfirm() {
    await changeStatus(confirming.appointment, confirming.status);
    setConfirming(null);
  }

  async function handleCancel() {
    if (reason.trim().length < 3) {
      return setReasonError("Alasan minimal 3 karakter.");
    }

    const ok = await changeStatus(cancelTarget, "cancelled", reason.trim());
    if (ok) setCancelTarget(null);
    else setReasonError("Janji gagal dibatalkan. Lihat pesan di atas daftar.");
  }

  const summary = data.summary;

  return (
    <div>
      <h1 className="doctor-title">Antrean Pasien</h1>
      <p className="doctor-subtitle mb-6">Selamat datang, {session?.user.name}.</p>

      <div className="doctor-summary">
        <div className="stat-card">
          <p className="stat-value">{summary ? summary.today : "-"}</p>
          <p className="stat-label">Janji hari ini</p>
        </div>
        <div className="stat-card">
          <p className="stat-value">{summary ? summary.pending : "-"}</p>
          <p className="stat-label">Menunggu konfirmasi</p>
        </div>
        <div className="stat-card">
          <p className="stat-value">{summary ? summary.completed_month : "-"}</p>
          <p className="stat-label">Selesai bulan ini</p>
        </div>
      </div>

      <div className="doctor-toolbar">
        <div className="doctor-field">
          <label htmlFor="queue-date" className="label">Tanggal</label>
          <div className="doctor-date-controls">
            <button type="button" className="doctor-icon-button" aria-label="Hari sebelumnya"
              disabled={!date} onClick={() => setDate(addDays(date, -1))}>
              <ChevronLeft size={18} />
            </button>
            <input id="queue-date" type="date" value={date} onChange={(e) => setDate(e.target.value)}
              className="input doctor-input" />
            <button type="button" className="doctor-icon-button" aria-label="Hari berikutnya"
              disabled={!date} onClick={() => setDate(addDays(date, 1))}>
              <ChevronRight size={18} />
            </button>
            <button type="button" className={`btn btn-sm ${date === clinicTodayString() ? "" : "btn-outline"}`}
              onClick={() => setDate(clinicTodayString())}>
              Hari Ini
            </button>
            <button type="button" className={`btn btn-sm ${date === "" ? "" : "btn-outline"}`}
              onClick={() => setDate("")}>
              Semua Tanggal
            </button>
          </div>
        </div>

        <div className="doctor-field">
          <label htmlFor="queue-status" className="label">Status</label>
          <select id="queue-status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
            className="input doctor-input">
            <option value="all">Semua status</option>
            {STATUS_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
      </div>

      {notice && <div className="alert alert-success">{notice}</div>}
      {actionError && <div className="alert alert-error">{actionError}</div>}

      <h2 className="doctor-date-heading">{date ? formatDate(date) : "Semua Tanggal"}</h2>

      <LoadingState
        loading={loading}
        error={error}
        empty={ready && !error && appointments.length === 0}
        emptyText={date ? "Tidak ada janji pada tanggal ini." : "Belum ada janji temu."}
        loadingText="Mengambil antrean..."
        onRetry={reload}
      />

      {ready && !error && appointments.length > 0 && (
        <div className="doctor-queue">
          {appointments.map((appointment) => (
            <article key={appointment.id} className="doctor-appointment">
              <div className="doctor-appointment-schedule">
                {!date && (
                  <p className="doctor-appointment-date">{formatDateShort(appointment.visit_date)}</p>
                )}
                <p className="doctor-appointment-time">{appointment.visit_time}</p>
              </div>

              <div className="doctor-appointment-body">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="doctor-appointment-name">{appointment.patient_name}</h3>
                  <StatusBadge status={appointment.status} />
                  <PaymentBadge paymentStatus={appointment.payment_status} appointmentStatus={appointment.status} />
                </div>
                <p className="doctor-appointment-complaint">Keluhan: {appointment.complaint}</p>
                {appointment.status === "cancelled" && appointment.cancellation_reason && (
                  <p className="doctor-appointment-complaint">
                    Alasan pembatalan: {appointment.cancellation_reason}
                  </p>
                )}
              </div>

              <div className="doctor-appointment-actions">
                <button type="button" className="btn btn-sm btn-outline"
                  onClick={() => setDetail(appointment)}>
                  Detail
                </button>
                {availableActions(appointment).map((status) => (
                  <button key={status} type="button" disabled={saving}
                    className={`btn btn-sm ${ACTIONS[status].style}`}
                    onClick={() => handleAction(appointment, status)}>
                    {ACTIONS[status].label}
                  </button>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}

      {detail && <PatientDetailModal appointment={detail} onClose={() => setDetail(null)} />}

      {confirming && (
        <ConfirmModal
          title={CONFIRM_TEXT[confirming.status].title}
          message={`${confirming.appointment.patient_name}, pukul ${confirming.appointment.visit_time} WIB. ${CONFIRM_TEXT[confirming.status].message}`}
          confirmText={CONFIRM_TEXT[confirming.status].confirmText}
          loading={saving}
          onClose={() => setConfirming(null)}
          onConfirm={handleConfirm}
        />
      )}

      {cancelTarget && (
        <CancelAppointmentModal
          appointment={cancelTarget}
          reason={reason}
          error={reasonError}
          loading={saving}
          onChange={(value) => {
            setReason(value);
            setReasonError("");
          }}
          onClose={() => setCancelTarget(null)}
          onConfirm={handleCancel}
        />
      )}
    </div>
  );
}
