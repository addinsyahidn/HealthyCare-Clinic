import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import LoadingState from "../../components/LoadingState.jsx";
import { apiFetch } from "../../utils/api.js";
import { formatDay } from "../../utils/format.js";

const MAX_ROWS = 200; // batas yang dikirim backend

export default function AdminPatients() {
  const [search, setSearch] = useState(""); // isi kolom pencarian
  const [query, setQuery] = useState(""); // pencarian yang sedang diterapkan
  const [reloadKey, setReloadKey] = useState(0);
  const [data, setData] = useState({ key: "", rows: [], error: "" });

  const queryKey = `${query}|${reloadKey}`;

  // Ambil daftar pasien (dengan pencarian nama jika ada)
  useEffect(() => {
    let ignore = false;
    const params = new URLSearchParams();
    if (query) params.set("q", query);

    apiFetch(`/admin/patients?${params}`)
      .then((result) => {
        if (!ignore) setData({ key: queryKey, rows: result.data, error: "" });
      })
      .catch((err) => {
        if (!ignore) setData({ key: queryKey, rows: [], error: err.message });
      });

    return () => {
      ignore = true;
    };
  }, [query, queryKey]);

  const ready = data.key === queryKey;
  const loading = !ready;
  const error = ready ? data.error : "";
  const rows = ready ? data.rows : [];

  function handleSubmit(e) {
    e.preventDefault();
    setQuery(search.trim());
  }

  function handleReset() {
    setSearch("");
    setQuery("");
  }

  return (
    <div>
      <h1 className="admin-title">Pasien</h1>
      <p className="admin-subtitle mb-6">Daftar pasien yang terdaftar di klinik.</p>

      <form onSubmit={handleSubmit} className="admin-toolbar" role="search">
        <div className="admin-filter">
          <label htmlFor="patient-search" className="label">Cari nama</label>
          <input id="patient-search" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Ketik nama pasien" className="input" />
        </div>
        <button type="submit" className="btn">
          <Search size={16} /> Cari
        </button>
        {(search || query) && (
          <button type="button" className="btn btn-outline" onClick={handleReset}>
            Reset
          </button>
        )}
      </form>

      <LoadingState
        loading={loading}
        error={error}
        empty={ready && !error && rows.length === 0}
        emptyText={query ? "Tidak ada pasien dengan nama itu." : "Belum ada pasien terdaftar."}
        loadingText="Mengambil data pasien..."
        onRetry={() => setReloadKey((key) => key + 1)}
      />

      {ready && !error && rows.length > 0 && (
        <>
          <div className="admin-card admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Nama</th>
                  <th>Email</th>
                  <th>Telepon</th>
                  <th>Terdaftar</th>
                  <th>Jumlah janji</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((patient) => (
                  <tr key={patient.id}>
                    <td className="font-medium text-slate-800">{patient.full_name}</td>
                    <td>{patient.email}</td>
                    <td>{patient.phone}</td>
                    <td className="whitespace-nowrap">{formatDay(patient.created_at)}</td>
                    <td>{patient.appointment_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows.length >= MAX_ROWS && (
            <p className="admin-help">Menampilkan {MAX_ROWS} pasien terbaru. Gunakan pencarian untuk mempersempit.</p>
          )}
        </>
      )}
    </div>
  );
}
