import { cloneElement, isValidElement, useEffect, useId, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ImagePlus, LoaderCircle, Plus, Trash2, X } from "lucide-react";
import DoctorPhoto from "../../components/DoctorPhoto.jsx";
import LoadingState from "../../components/LoadingState.jsx";
import { apiFetch } from "../../utils/api.js";
import { DAYS } from "../../utils/days.js";
import { validateDoctorForm } from "../../utils/validators.js";

const emptyForm = {
  full_name: "",
  email: "",
  password: "",
  phone: "",
  specialization_id: "",
  experience_years: "",
  education: "",
  about: "",
  consultation_fee: "",
};

const newSchedule = () => ({ day_of_week: "monday", start_time: "08:00", end_time: "15:00" });

// Satu kolom form: label + isi + pesan error.
// Label dihubungkan ke kolom isinya lewat id, jadi mengklik label memfokuskan kolom
// dan pembaca layar membacakan label yang benar. htmlFor dipakai jika isinya
// berupa pembungkus (bukan satu input langsung).
function Field({ label, error, help, htmlFor, children }) {
  const generatedId = useId();
  const id = htmlFor || generatedId;
  const control = isValidElement(children) && !htmlFor ? cloneElement(children, { id }) : children;

  return (
    <div className="admin-field">
      <label htmlFor={id} className="label">{label}</label>
      {control}
      {help && !error && <p className="admin-help">{help}</p>}
      {error && <p className="admin-error">{error}</p>}
    </div>
  );
}

// Dipakai untuk tambah (/admin/doctors/new) dan ubah (/admin/doctors/:id/edit)
export default function DoctorForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(emptyForm);
  const [expertise, setExpertise] = useState([]);
  const [expertiseInput, setExpertiseInput] = useState("");
  const [schedules, setSchedules] = useState([newSchedule()]);
  const [specializations, setSpecializations] = useState([]);

  const [currentPhoto, setCurrentPhoto] = useState(""); // foto yang sudah tersimpan (mode ubah)
  const [photoFile, setPhotoFile] = useState(null); // foto baru yang dipilih
  const [photoPreview, setPhotoPreview] = useState("");
  const previewRef = useRef(""); // alamat pratinjau terakhir, supaya bisa dibebaskan
  const fileInputRef = useRef(null); // kolom file yang disembunyikan
  const [dragging, setDragging] = useState(false); // sedang menyeret file di atas kotak foto

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [reloadKey, setReloadKey] = useState(0); // dinaikkan untuk memuat ulang data

  // Ambil daftar spesialisasi (dan data dokter saat mode ubah)
  useEffect(() => {
    let ignore = false; // mencegah respons lama menimpa data jika halaman sudah berpindah

    async function loadData() {
      try {
        const [specResult, doctorResult] = await Promise.all([
          apiFetch("/specializations"),
          isEdit ? apiFetch(`/admin/doctors/${id}`) : Promise.resolve(null),
        ]);
        if (ignore) return;

        setSpecializations(specResult.data);

        if (doctorResult) {
          const d = doctorResult.data;
          setForm({
            full_name: d.full_name,
            email: d.email,
            password: "",
            phone: d.phone,
            specialization_id: String(d.specialization_id),
            experience_years: String(d.experience_years),
            education: d.education || "",
            about: d.about || "",
            consultation_fee: String(d.consultation_fee),
          });
          setExpertise(d.expertise);
          setSchedules(d.schedules.length > 0 ? d.schedules : [newSchedule()]);
          setCurrentPhoto(d.photo_url || "");
        }
      } catch (err) {
        if (!ignore) setLoadError(err.message);
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadData();
    return () => {
      ignore = true;
    };
  }, [id, isEdit, reloadKey]);

  // Tombol "Coba lagi" saat pengambilan data gagal
  function handleRetry() {
    setLoadError("");
    setLoading(true);
    setReloadKey((key) => key + 1);
  }

  // Bebaskan alamat pratinjau foto saat halaman ditutup
  useEffect(() => {
    return () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    };
  }, []);

  function clearError(name) {
    setErrors((prev) => ({ ...prev, [name]: "" }));
    setServerError("");
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    clearError(name);
  }

  // Memeriksa dan memilih foto, baik dari tombol maupun tarik-lepas
  function selectPhoto(file) {
    if (!file) return;

    if (file.type !== "image/png" || !file.name.toLowerCase().endsWith(".png")) {
      return setErrors((prev) => ({ ...prev, photo: "Foto harus berformat PNG." }));
    }
    if (file.size > 2 * 1024 * 1024) {
      return setErrors((prev) => ({ ...prev, photo: "Ukuran foto maksimal 2 MB." }));
    }

    // Buat pratinjau baru dan bebaskan yang lama
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = URL.createObjectURL(file);
    setPhotoPreview(previewRef.current);
    setPhotoFile(file);
    clearError("photo");
  }

  function handlePhotoChange(e) {
    selectPhoto(e.target.files[0]);
    e.target.value = ""; // supaya file yang sama bisa dipilih lagi
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    selectPhoto(e.dataTransfer.files[0]);
  }

  // ----- Bidang penanganan -----
  function addExpertise() {
    const name = expertiseInput.trim();
    if (name === "") return;

    if (name.length > 80) {
      return setErrors((prev) => ({ ...prev, expertise: "Tiap bidang maksimal 80 karakter." }));
    }
    if (expertise.length >= 10) {
      return setErrors((prev) => ({ ...prev, expertise: "Maksimal 10 bidang penanganan." }));
    }
    if (!expertise.some((item) => item.toLowerCase() === name.toLowerCase())) {
      setExpertise((prev) => [...prev, name]);
    }
    setExpertiseInput("");
    clearError("expertise");
  }

  function removeExpertise(name) {
    setExpertise((prev) => prev.filter((item) => item !== name));
  }

  // ----- Jadwal praktik -----
  function updateSchedule(index, field, value) {
    setSchedules((prev) => prev.map((s, i) => (i === index ? { ...s, [field]: value } : s)));
    clearError("schedules");
  }

  function addSchedule() {
    setSchedules((prev) => [...prev, newSchedule()]);
  }

  function removeSchedule(index) {
    setSchedules((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const found = validateDoctorForm(form, expertise, schedules, {
      isEdit,
      hasPhoto: Boolean(photoFile) || Boolean(currentPhoto),
    });
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    // Teks dan file dikirim sebagai FormData (multipart) supaya foto ikut terkirim
    const body = new FormData();
    for (const key of Object.keys(emptyForm)) {
      if (key === "password" && form.password === "") continue;
      body.append(key, form[key]);
    }
    body.append("expertise", JSON.stringify(expertise));
    body.append("schedules", JSON.stringify(schedules));
    if (photoFile) body.append("photo", photoFile);

    try {
      setSaving(true);
      setServerError("");

      await apiFetch(isEdit ? `/admin/doctors/${id}` : "/admin/doctors", {
        method: isEdit ? "PUT" : "POST",
        body,
      });

      navigate("/admin/doctors", {
        state: { message: isEdit ? "Data dokter berhasil diperbarui." : "Dokter berhasil ditambahkan." },
      });
    } catch (err) {
      // Error per kolom dari backend (misalnya email sudah terdaftar)
      if (Object.keys(err.errors).length > 0) setErrors(err.errors);
      else setServerError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const inputClass = (name) => `input ${errors[name] ? "input-error" : ""}`;

  if (loading || loadError) {
    return (
      <LoadingState
        loading={loading}
        error={loadError}
        loadingText="Mengambil data..."
        onRetry={handleRetry}
      />
    );
  }

  return (
    <div>
      <button type="button" className="admin-back" onClick={() => navigate("/admin/doctors")}>
        <ArrowLeft size={18} /> Kembali ke daftar dokter
      </button>

      <h1 className="admin-title">{isEdit ? "Ubah Dokter" : "Tambah Dokter"}</h1>
      <p className="admin-subtitle mb-6">
        {isEdit ? "Perbarui data dokter di bawah ini." : "Isi data dokter dan akun login-nya."}
      </p>

      {serverError && <div className="alert alert-error">{serverError}</div>}

      <form onSubmit={handleSubmit} noValidate className="admin-form">
        {/* ===== Akun login ===== */}
        <section className="admin-card admin-section">
          <h2 className="admin-section-title">Akun Login</h2>
          <div className="admin-grid">
            <Field label="Email" error={errors.email}>
              <input name="email" type="email" value={form.email} onChange={handleChange}
                placeholder="dokter@email.com" className={inputClass("email")} />
            </Field>
            <Field
              label={isEdit ? "Password Baru" : "Password"}
              error={errors.password}
              help={isEdit ? "Kosongkan jika tidak ingin mengganti password." : "Minimal 8 karakter."}
            >
              <input name="password" type="password" value={form.password} onChange={handleChange}
                autoComplete="new-password" className={inputClass("password")} />
            </Field>
          </div>
        </section>

        {/* ===== Profil ===== */}
        <section className="admin-card admin-section">
          <h2 className="admin-section-title">Profil Dokter</h2>
          <div className="admin-grid">
            <Field label="Nama Lengkap" error={errors.full_name}>
              <input name="full_name" value={form.full_name} onChange={handleChange}
                placeholder="dr. Nama Dokter, Sp.A" className={inputClass("full_name")} />
            </Field>
            <Field label="Spesialisasi" error={errors.specialization_id}>
              <select name="specialization_id" value={form.specialization_id} onChange={handleChange}
                className={inputClass("specialization_id")}>
                <option value="">-- Pilih spesialisasi --</option>
                {specializations.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Nomor Telepon" error={errors.phone}>
              <input name="phone" type="tel" value={form.phone} onChange={handleChange}
                placeholder="081234567890" className={inputClass("phone")} />
            </Field>
            <Field label="Pengalaman (tahun)" error={errors.experience_years}>
              <input name="experience_years" type="number" min="0" value={form.experience_years}
                onChange={handleChange} className={inputClass("experience_years")} />
            </Field>
            <Field label="Pendidikan" error={errors.education}>
              <input name="education" value={form.education} onChange={handleChange}
                placeholder="S1 Kedokteran, Sp. A" className={inputClass("education")} />
            </Field>
            <Field label="Tarif Konsultasi (Rp)" error={errors.consultation_fee}>
              <input name="consultation_fee" type="number" min="0" value={form.consultation_fee}
                onChange={handleChange} className={inputClass("consultation_fee")} />
            </Field>
          </div>
          <Field label="Tentang Dokter" error={errors.about}>
            <textarea name="about" rows="4" value={form.about} onChange={handleChange}
              className={inputClass("about")} />
          </Field>
        </section>

        {/* ===== Bidang penanganan ===== */}
        <section className="admin-card admin-section">
          <h2 className="admin-section-title">Bidang Penanganan</h2>
          <Field label="Tambah bidang" htmlFor="expertise-input" error={errors.expertise} help="Tekan Enter atau tombol Tambah. Maksimal 10.">
            <div className="flex gap-2">
              <input
                id="expertise-input"
                value={expertiseInput}
                onChange={(e) => setExpertiseInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addExpertise();
                  }
                }}
                placeholder="Contoh: Sinusitis"
                className={inputClass("expertise")}
              />
              <button type="button" className="btn" onClick={addExpertise}>Tambah</button>
            </div>
          </Field>
          <div className="flex flex-wrap gap-2">
            {expertise.map((name) => (
              <span key={name} className="admin-chip">
                {name}
                <button
                  type="button"
                  className="p-1 -mr-1 rounded-full hover:bg-sky-100"
                  onClick={() => removeExpertise(name)}
                  aria-label={`Hapus ${name}`}
                >
                  <X size={14} />
                </button>
              </span>
            ))}
          </div>
        </section>

        {/* ===== Jadwal praktik ===== */}
        <section className="admin-card admin-section">
          <h2 className="admin-section-title">Jadwal Praktik</h2>
          {schedules.map((schedule, index) => (
            <div key={index} className="admin-schedule-row">
              <select value={schedule.day_of_week} className="input col-span-2 sm:col-span-1"
                aria-label={`Hari jadwal ${index + 1}`}
                onChange={(e) => updateSchedule(index, "day_of_week", e.target.value)}>
                {DAYS.map((day) => (
                  <option key={day.value} value={day.value}>{day.label}</option>
                ))}
              </select>
              <input type="time" step="1800" value={schedule.start_time} className="input"
                aria-label={`Jam mulai jadwal ${index + 1}`}
                onChange={(e) => updateSchedule(index, "start_time", e.target.value)} />
              <span className="hidden sm:block text-slate-500">s/d</span>
              <input type="time" step="1800" value={schedule.end_time} className="input"
                aria-label={`Jam selesai jadwal ${index + 1}`}
                onChange={(e) => updateSchedule(index, "end_time", e.target.value)} />
              <button type="button" className="admin-icon-button col-span-2 sm:col-span-1 justify-self-end"
                aria-label="Hapus jadwal"
                onClick={() => removeSchedule(index)}>
                <Trash2 size={18} />
              </button>
            </div>
          ))}
          {errors.schedules && <p className="admin-error">{errors.schedules}</p>}
          <button type="button" className="btn btn-outline mt-2" onClick={addSchedule}>
            <Plus size={16} /> Tambah jadwal
          </button>
        </section>

        {/* ===== Foto ===== */}
        <section className="admin-card admin-section">
          <h2 className="admin-section-title">Foto Dokter</h2>
          <div className="flex flex-wrap items-center gap-5">
            <DoctorPhoto
              src={photoPreview || currentPhoto}
              alt="Foto dokter"
              className="admin-photo-large"
            />
            <div
              className={`admin-dropzone ${dragging ? "admin-dropzone-active" : ""} ${errors.photo ? "admin-dropzone-error" : ""}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false);
              }}
              onDrop={handleDrop}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".png"
                onChange={handlePhotoChange}
                className="hidden"
              />
              <button type="button" className="btn" onClick={() => fileInputRef.current?.click()}>
                <ImagePlus size={18} />
                {photoFile || currentPhoto ? "Ganti Foto" : "Pilih Foto"}
              </button>
              <p className="admin-dropzone-text">atau tarik dan lepas file PNG ke sini</p>
              {photoFile && <p className="admin-dropzone-file">{photoFile.name}</p>}
              <p className="admin-help">
                {isEdit ? "Pilih file hanya jika ingin mengganti foto. " : ""}
                Format PNG, maksimal 2 MB.
              </p>
              {errors.photo && <p className="admin-error">{errors.photo}</p>}
            </div>
          </div>
        </section>

        <div className="flex gap-3">
          <button type="submit" disabled={saving} className="btn btn-green">
            {saving ? <LoaderCircle size={18} className="animate-spin" /> : isEdit ? "Simpan Perubahan" : "Tambah Dokter"}
          </button>
          <button type="button" disabled={saving} className="btn btn-outline"
            onClick={() => navigate("/admin/doctors")}>
            Batal
          </button>
        </div>
      </form>
    </div>
  );
}
