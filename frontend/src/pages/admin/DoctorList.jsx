import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Pencil, Plus } from "lucide-react";
import DoctorPhoto from "../../components/DoctorPhoto.jsx";
import LoadingState from "../../components/LoadingState.jsx";
import ConfirmModal from "../../components/ConfirmModal.jsx";
import { apiFetch } from "../../utils/api.js";
import { formatRupiah } from "../../utils/format.js";

export default function DoctorList() {
  const navigate = useNavigate();
  const location = useLocation();

  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.message || "");
  const [actionError, setActionError] = useState("");
  const [target, setTarget] = useState(null); // dokter yang akan diaktifkan / dinonaktifkan
  const [saving, setSaving] = useState(false);

  // Ambil data setiap halaman dibuka
  useEffect(() => {
    fetchDoctors();
  }, []);

  async function fetchDoctors() {
    try {
      setLoading(true);
      setError("");

      const result = await apiFetch("/admin/doctors");
      setDoctors(result.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleToggleStatus() {
    try {
      setSaving(true);
      setActionError("");
      setNotice("");

      const result = await apiFetch(`/admin/doctors/${target.id}/status`, {
        method: "PATCH",
        body: { is_active: !target.is_active },
      });

      setDoctors((prev) => prev.map((d) => (d.id === target.id ? result.data : d)));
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
      <div className="admin-page-header">
        <div>
          <h1 className="admin-title">Kelola Dokter</h1>
          <p className="admin-subtitle">Tambah, ubah, dan atur status dokter klinik.</p>
        </div>
        <button type="button" className="btn" onClick={() => navigate("/admin/doctors/new")}>
          <Plus size={18} /> Tambah Dokter
        </button>
      </div>

      {notice && <div className="alert alert-success">{notice}</div>}
      {actionError && <div className="alert alert-error">{actionError}</div>}

      <LoadingState
        loading={loading}
        error={error}
        empty={!loading && !error && doctors.length === 0}
        emptyText="Belum ada dokter."
        loadingText="Mengambil data dokter..."
        onRetry={fetchDoctors}
      />

      {!loading && !error && doctors.length > 0 && (
        <div className="admin-card admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Foto</th>
                <th>Dokter</th>
                <th>Spesialisasi</th>
                <th>Tarif</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {doctors.map((doctor) => (
                <tr key={doctor.id}>
                  <td>
                    <DoctorPhoto src={doctor.photo_url} alt={doctor.full_name} className="admin-photo" />
                  </td>
                  <td>
                    <p className="font-medium text-slate-800">{doctor.full_name}</p>
                    <p className="text-xs text-slate-500">{doctor.email}</p>
                  </td>
                  <td>{doctor.specialization}</td>
                  <td>{formatRupiah(doctor.consultation_fee)}</td>
                  <td>
                    <span className={`badge ${doctor.is_active ? "admin-badge-active" : "admin-badge-inactive"}`}>
                      {doctor.is_active ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => navigate(`/admin/doctors/${doctor.id}/edit`)}
                      >
                        <Pencil size={16} /> Ubah
                      </button>
                      <button
                        type="button"
                        className={`btn ${doctor.is_active ? "btn-red" : "btn-green"}`}
                        onClick={() => setTarget(doctor)}
                      >
                        {doctor.is_active ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {target && (
        <ConfirmModal
          title={target.is_active ? "Nonaktifkan dokter?" : "Aktifkan dokter?"}
          message={
            target.is_active
              ? `${target.full_name} tidak akan tampil di halaman pasien dan tidak bisa login. Riwayat janji tetap tersimpan.`
              : `${target.full_name} akan tampil kembali di halaman pasien dan bisa login.`
          }
          confirmText={target.is_active ? "Nonaktifkan" : "Aktifkan"}
          danger={target.is_active}
          loading={saving}
          onClose={() => setTarget(null)}
          onConfirm={handleToggleStatus}
        />
      )}
    </div>
  );
}
