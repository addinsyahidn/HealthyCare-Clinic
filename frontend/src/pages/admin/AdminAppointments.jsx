import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ConfirmModal from "../../components/ConfirmModal.jsx";
import LoadingState from "../../components/LoadingState.jsx";
import PaymentBadge from "../../components/PaymentBadge.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import { apiFetch } from "../../utils/api.js";
import { formatDateShort, formatRupiah } from "../../utils/format.js";
import { PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS, STATUS_OPTIONS } from "../../utils/labels.js";

// Pilihan filter pembayaran. "Gagal" tidak dihasilkan aplikasi, jadi tidak ditawarkan.
const PAYMENT_FILTERS = [
  ["unpaid", "Belum dibayar"],
  ...Object.entries(PAYMENT_STATUS_LABELS).filter(([value]) => value !== "failed"),
];

const MAX_ROWS = 200; // batas yang dikirim backend

export default function AdminAppointments() {
  const [searchParams] = useSearchParams();

  // Filter awal bisa datang dari kartu dashboard (?date=... atau ?payment=...)
  const initialDate = searchParams.get("date") || "";
  const initialPayment = searchParams.get("payment");

  const [date, setDate] = useState(/^\d{4}-\d{2}-\d{2}$/.test(initialDate) ? initialDate : "");
  const [status, setStatus] = useState("all");
  const [payment, setPayment] = useState(
    PAYMENT_FILTERS.some(([value]) => value === initialPayment) ? initialPayment : "all",
  );
  const [reloadKey, setReloadKey] = useState(0);
  const [data, setData] = useState({ key: "", rows: [], error: "" });

  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [target, setTarget] = useState(null); // baris yang akan ditandai lunas
  const [saving, setSaving] = useState(false);

  const queryKey = `${date}|${status}|${payment}|${reloadKey}`;

  // Ambil daftar janji sesuai filter
  useEffect(() => {
    let ignore = false;
    const params = new URLSearchParams();
    if (date) params.set("date", date);
    if (status !== "all") params.set("status", status);
    if (payment !== "all") params.set("payment_status", payment);

    apiFetch(`/admin/appointments?${params}`)
      .then((result) => {
        if (!ignore) setData({ key: queryKey, rows: result.data, error: "" });
      })
      .catch((err) => {
        if (!ignore) setData({ key: queryKey, rows: [], error: err.message });
      });

    return () => {
      ignore = true;
    };
  }, [date, status, payment, queryKey]);

  const ready = data.key === queryKey;
  const loading = !ready;
  const error = ready ? data.error : "";
  const rows = ready ? data.rows : [];

  async function handleMarkPaid() {
    try {
      setSaving(true);
      setActionError("");
      setNotice("");

      const result = await apiFetch(`/admin/payments/${target.payment_id}/paid`, { method: "PATCH" });

      // Perbarui baris tanpa memuat ulang daftar
      setData((prev) => ({
        ...prev,
        rows: prev.rows.map((row) =>
          row.payment_id === target.payment_id ? { ...row, payment_status: result.data.status } : row,
        ),
      }));
      setNotice(result.message);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSaving(false);
      setTarget(null);
    }
  }

  return (
    <div>
      <h1 className="admin-title">Janji Temu</h1>
      <p className="admin-subtitle mb-6">Semua janji temu beserta status pembayarannya.</p>

      <div className="admin-toolbar">
        <div className="admin-filter">
          <label htmlFor="filter-date" className="label">Tanggal</label>
          <div className="flex gap-2">
            <input id="filter-date" type="date" value={date} onChange={(e) => setDate(e.target.value)}
              className="input" />
            {date && (
              <button type="button" className="btn btn-outline" onClick={() => setDate("")}>
                Semua tanggal
              </button>
            )}
          </div>
        </div>

        <div className="admin-filter">
          <label htmlFor="filter-status" className="label">Status janji</label>
          <select id="filter-status" value={status} onChange={(e) => setStatus(e.target.value)}
            className="input">
            <option value="all">Semua status</option>
            {STATUS_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>

        <div className="admin-filter">
          <label htmlFor="filter-payment" className="label">Pembayaran</label>
          <select id="filter-payment" value={payment} onChange={(e) => setPayment(e.target.value)}
            className="input">
            <option value="all">Semua pembayaran</option>
            {PAYMENT_FILTERS.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
      </div>

      {notice && <div className="alert alert-success">{notice}</div>}
      {actionError && <div className="alert alert-error">{actionError}</div>}

      <LoadingState
        loading={loading}
        error={error}
        empty={ready && !error && rows.length === 0}
        emptyText="Tidak ada janji yang cocok dengan filter."
        loadingText="Mengambil data janji..."
        onRetry={() => setReloadKey((key) => key + 1)}
      />

      {ready && !error && rows.length > 0 && (
        <>
          <div className="admin-card admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Jam</th>
                  <th>Pasien</th>
                  <th>Dokter</th>
                  <th>Status</th>
                  <th>Pembayaran</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td className="whitespace-nowrap">{formatDateShort(row.visit_date)}</td>
                    <td>{row.visit_time}</td>
                    <td className="font-medium text-slate-800">{row.patient_name}</td>
                    <td>
                      <p>{row.doctor_name}</p>
                      <p className="admin-muted">Spesialis {row.specialization}</p>
                    </td>
                    <td><StatusBadge status={row.status} /></td>
                    <td>
                      <div className="admin-payment-cell">
                        <PaymentBadge paymentStatus={row.payment_status} appointmentStatus={row.status} />
                        {row.payment_method && (
                          <span className="admin-muted">
                            {PAYMENT_METHOD_LABELS[row.payment_method]} &middot; {formatRupiah(row.payment_amount)}
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      {row.payment_status === "pending" && row.payment_method === "cash" && (
                        <button type="button" className="btn btn-green"
                          onClick={() => setTarget(row)}>
                          Tandai Lunas
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows.length >= MAX_ROWS && (
            <p className="admin-help">Menampilkan {MAX_ROWS} janji terbaru. Gunakan filter untuk mempersempit.</p>
          )}
        </>
      )}

      {target && (
        <ConfirmModal
          title="Tandai pembayaran lunas?"
          message={`${target.patient_name} membayar ${formatRupiah(target.payment_amount)} secara tunai di kasir klinik.`}
          confirmText="Ya, tandai lunas"
          loading={saving}
          onClose={() => setTarget(null)}
          onConfirm={handleMarkPaid}
        />
      )}
    </div>
  );
}
