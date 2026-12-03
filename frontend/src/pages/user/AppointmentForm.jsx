import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { LoaderCircle } from "lucide-react";
import LoadingState from "../../components/LoadingState.jsx";
import PracticeDatePicker from "../../components/PracticeDatePicker.jsx";
import { apiFetch } from "../../utils/api.js";
import { getSession } from "../../utils/auth.js";
import { dayLabel, dayValueOfDate, practiceDays } from "../../utils/days.js";
import { MAX_DAYS_AHEAD, addDays, clinicTodayString, formatRupiah } from "../../utils/format.js";
import { validateAppointmentForm } from "../../utils/validators.js";

export default function AppointmentForm() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Nama diambil dari akun yang login dan tidak bisa diubah
  const name = getSession()?.user.name ?? "";

  const today = clinicTodayString();
  const maxDate = addDays(today, MAX_DAYS_AHEAD);

  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Dokter bisa sudah terpilih dari tombol "Buat Janji" di beranda (?doctor=ID)
  const [form, setForm] = useState({
    doctor_id: searchParams.get("doctor") || "",
    visit_date: "",
    visit_time: "",
    complaint: "",
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);

  // Ambil daftar dokter aktif
  useEffect(() => {
    let ignore = false;

    async function loadDoctors() {
      try {
        const result = await apiFetch("/doctors");
        if (ignore) return;

        setDoctors(result.data);
        // Kosongkan pilihan jika id dari alamat tidak cocok dengan dokter mana pun
        setForm((prev) =>
          result.data.some((d) => String(d.id) === prev.doctor_id) ? prev : { ...prev, doctor_id: "" },
        );
      } catch (err) {
        if (!ignore) setLoadError(err.message);
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadDoctors();
    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  function handleRetry() {
    setLoadError("");
    setLoading(true);
    setReloadKey((key) => key + 1);
  }

  // ----- Jam tersedia: diambil ulang setiap dokter atau tanggal berubah -----
  const [slotReload, setSlotReload] = useState(0); // dinaikkan untuk memuat ulang jam
  const [slotState, setSlotState] = useState({ key: "", list: [], error: "" });

  const selectedDoctor = doctors.find((d) => String(d.id) === form.doctor_id);
  const dateOk = form.visit_date !== "" && form.visit_date >= today && form.visit_date <= maxDate;
  const slotKey = form.doctor_id && dateOk ? `${form.doctor_id}|${form.visit_date}|${slotReload}` : "";

  useEffect(() => {
    if (!slotKey) return;

    let ignore = false;
    const [doctorId, date] = slotKey.split("|");

    apiFetch(`/doctors/${doctorId}/slots?date=${date}`)
      .then((result) => {
        if (!ignore) setSlotState({ key: slotKey, list: result.data, error: "" });
      })
      .catch((err) => {
        if (!ignore) setSlotState({ key: slotKey, list: [], error: err.message });
      });

    return () => {
      ignore = true;
    };
  }, [slotKey]);

  const slotsReady = slotKey !== "" && slotState.key === slotKey;
  const slots = slotsReady ? slotState.list : [];
  const slotsLoading = slotKey !== "" && !slotsReady;
  const slotsError = slotsReady ? slotState.error : "";

  // Petunjuk jika tanggal yang dipilih bukan hari praktik dokter
  const doctorDays = selectedDoctor ? practiceDays(selectedDoctor.schedules) : [];
  const isPracticeDay =
    !selectedDoctor || !dateOk || doctorDays.some((day) => day.value === dayValueOfDate(form.visit_date));

  function handleChange(e) {
    const { name: field, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [field]: value,
      ...(field === "doctor_id" ? { visit_date: "", visit_time: "" } : {}),
      ...(field === "visit_date" ? { visit_time: "" } : {}),
    }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
    setServerError("");
  }

  function selectDate(dateString) {
    setForm((prev) => ({ ...prev, visit_date: dateString, visit_time: "" }));
    setErrors((prev) => ({ ...prev, visit_date: "", visit_time: "" }));
    setServerError("");
  }

  function selectTime(time) {
    setForm((prev) => ({ ...prev, visit_time: time }));
    setErrors((prev) => ({ ...prev, visit_time: "" }));
    setServerError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const found = validateAppointmentForm({ name, ...form }, { today, maxDate });
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    try {
      setSaving(true);
      setServerError("");

      await apiFetch("/appointments", {
        method: "POST",
        body: {
          doctor_id: Number(form.doctor_id),
          visit_date: form.visit_date,
          visit_time: form.visit_time,
          complaint: form.complaint.trim(),
        },
      });

      navigate("/user/appointments", { state: { message: "Janji temu berhasil dibuat." } });
    } catch (err) {
      if (Object.keys(err.errors).length > 0) setErrors(err.errors);
      else setServerError(err.message);

      // Jam baru saja diambil orang lain: muat ulang daftar jam
      if (err.status === 409) {
        setForm((prev) => ({ ...prev, visit_time: "" }));
        setSlotReload((n) => n + 1);
      }
    } finally {
      setSaving(false);
    }
  }

  const inputClass = (field) => `input ${errors[field] ? "input-error" : ""}`;

  if (loading || loadError) {
    return (
      <div className="user-content">
        <LoadingState
          loading={loading}
          error={loadError}
          loadingText="Menyiapkan form..."
          onRetry={handleRetry}
        />
      </div>
    );
  }

  return (
    <div className="user-content">
      <h1 className="user-title">Buat Janji Temu</h1>
      <p className="user-subtitle mb-6">Pilih dokter, tanggal, dan jam kunjungan.</p>

      {serverError && <div className="alert alert-error">{serverError}</div>}

      <form onSubmit={handleSubmit} noValidate className="user-card user-form">
        <div className="user-field">
          <label htmlFor="name" className="label">Nama Pasien</label>
          <input id="name" value={name} readOnly className="input user-input-readonly" />
          <p className="user-help">Nama diambil dari akun Anda.</p>
          {errors.name && <p className="user-error">{errors.name}</p>}
        </div>

        <div className="user-field">
          <label htmlFor="doctor_id" className="label">Dokter</label>
          <select id="doctor_id" name="doctor_id" value={form.doctor_id} onChange={handleChange}
            className={inputClass("doctor_id")}>
            <option value="">-- Pilih dokter --</option>
            {doctors.map((doctor) => (
              <option key={doctor.id} value={doctor.id}>
                {doctor.full_name} (Spesialis {doctor.specialization})
              </option>
            ))}
          </select>
          {selectedDoctor && (
            <p className="user-info-box">
              Praktik: {doctorDays.map((day) => day.label).join(", ")} &middot;{" "}
              {formatRupiah(selectedDoctor.consultation_fee)}
            </p>
          )}
          {errors.doctor_id && <p className="user-error">{errors.doctor_id}</p>}
        </div>

        <div className="user-field">
          <label htmlFor="visit_date" className="label">Tanggal Kunjungan</label>
          <PracticeDatePicker
            id="visit_date"
            value={form.visit_date}
            onChange={selectDate}
            min={today}
            max={maxDate}
            practiceDayValues={doctorDays.map((day) => day.value)}
            disabled={!selectedDoctor}
            error={Boolean(errors.visit_date)}
          />
          {errors.visit_date && <p className="user-error">{errors.visit_date}</p>}
        </div>

        <div className="user-field">
          <p className="label">Jam Kunjungan</p>

          {(!form.doctor_id || !dateOk) && (
            <p className="user-help">Pilih dokter dan tanggal untuk melihat jam yang tersedia.</p>
          )}
          {slotsLoading && <p className="user-help">Memuat jam tersedia...</p>}
          {slotsError && <p className="user-error">{slotsError}</p>}

          {slotsReady && !slotsError && slots.length === 0 && (
            <p className="user-help">
              {isPracticeDay
                ? "Tidak ada jam kosong pada tanggal ini. Coba tanggal lain."
                : `Dokter tidak praktik pada hari ${dayLabel(dayValueOfDate(form.visit_date))}. Hari praktik: ${doctorDays.map((day) => day.label).join(", ")}.`}
            </p>
          )}

          {slots.length > 0 && (
            <div className="user-slot-grid" role="group" aria-label="Jam tersedia">
              {slots.map((time) => (
                <button key={time} type="button" onClick={() => selectTime(time)}
                  className={`user-slot ${form.visit_time === time ? "user-slot-active" : ""}`}>
                  {time}
                </button>
              ))}
            </div>
          )}
          {errors.visit_time && <p className="user-error">{errors.visit_time}</p>}
        </div>

        <div className="user-field">
          <label htmlFor="complaint" className="label">Keluhan</label>
          <textarea id="complaint" name="complaint" rows="4" value={form.complaint} onChange={handleChange}
            placeholder="Ceritakan keluhan Anda" className={inputClass("complaint")} />
          {errors.complaint && <p className="user-error">{errors.complaint}</p>}
        </div>

        <div className="flex gap-3">
          <button type="submit" disabled={saving} className="btn btn-green">
            {saving ? <LoaderCircle size={18} className="animate-spin" /> : "Kirim Janji Temu"}
          </button>
          <button type="button" disabled={saving} className="btn btn-outline"
            onClick={() => navigate("/user")}>
            Batal
          </button>
        </div>
      </form>
    </div>
  );
}
