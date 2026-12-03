// Validasi di sisi frontend. Aturannya sama dengan backend
// (middleware/validateRegister.js). Setiap fungsi mengembalikan
// pesan error, atau string kosong jika nilainya valid.

export function validateName(value) {
  const nama = String(value ?? "").trim().replace(/\s+/g, " ");
  if (nama === "") return "Nama lengkap wajib diisi.";
  if (!/^[\p{L}][\p{L}\s.'-]*$/u.test(nama)) {
    return "Nama tidak boleh mengandung angka atau simbol.";
  }
  if (nama.length < 3) return "Nama minimal 3 karakter.";
  if (nama.length > 100) return "Nama maksimal 100 karakter.";
  return "";
}

export function validateEmail(value) {
  const email = String(value ?? "").trim();
  if (email === "") return "Email wajib diisi.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return "Format email tidak valid (contoh: nama@email.com).";
  }
  if (email.length > 150) return "Email maksimal 150 karakter.";
  return "";
}

export function validatePhone(value) {
  const phone = String(value ?? "").replace(/[\s-]/g, "");
  if (phone === "") return "Nomor telepon wajib diisi.";
  if (!/^(\+62|62|0)8\d{8,12}$/.test(phone)) {
    return "Nomor telepon tidak valid (contoh: 081234567890).";
  }
  return "";
}

export function validatePassword(value) {
  const password = String(value ?? "");
  if (password === "") return "Password wajib diisi.";
  if (password.length < 8) return "Password minimal 8 karakter.";
  if (new TextEncoder().encode(password).length > 72) {
    return "Password terlalu panjang (maksimal 72 byte).";
  }
  return "";
}

// ===== Validasi form dokter (aturan sama dengan backend: middleware/validateDoctor.js) =====

export function validateDoctorName(value) {
  const nama = String(value ?? "").trim().replace(/\s+/g, " ");
  if (nama === "") return "Nama dokter wajib diisi.";
  if (!/^[\p{L}][\p{L}\s.,'-]*$/u.test(nama)) return "Nama tidak boleh mengandung angka.";
  if (nama.length < 3) return "Nama minimal 3 karakter.";
  if (nama.length > 100) return "Nama maksimal 100 karakter.";
  return "";
}

// Mengembalikan object error per kolom; object kosong berarti valid.
// hasPhoto = true jika sudah memilih file baru ATAU dokter sudah punya foto.
export function validateDoctorForm(form, expertise, schedules, { isEdit, hasPhoto }) {
  const errors = {};

  const nameError = validateDoctorName(form.full_name);
  if (nameError) errors.full_name = nameError;

  const emailError = validateEmail(form.email);
  if (emailError) errors.email = emailError;

  // Password wajib saat tambah; saat ubah hanya jika diisi
  if (!isEdit || form.password !== "") {
    const passwordError = validatePassword(form.password);
    if (passwordError) errors.password = passwordError;
  }

  const phoneError = validatePhone(form.phone);
  if (phoneError) errors.phone = phoneError;

  if (!form.specialization_id) errors.specialization_id = "Spesialisasi wajib dipilih.";

  const experience = Number(form.experience_years);
  if (String(form.experience_years).trim() === "" || !Number.isInteger(experience) || experience < 0 || experience > 70) {
    errors.experience_years = "Pengalaman harus berupa angka bulat 0 sampai 70.";
  }

  if (form.education.trim() === "") errors.education = "Pendidikan wajib diisi.";
  else if (form.education.trim().length > 150) errors.education = "Pendidikan maksimal 150 karakter.";

  if (form.about.trim() === "") errors.about = "Deskripsi dokter wajib diisi.";

  const fee = Number(form.consultation_fee);
  if (String(form.consultation_fee).trim() === "" || !Number.isFinite(fee) || fee < 0 || fee > 99999999) {
    errors.consultation_fee = "Tarif harus berupa angka 0 sampai 99.999.999.";
  }

  if (expertise.length === 0) errors.expertise = "Minimal satu bidang penanganan.";

  if (schedules.length === 0) {
    errors.schedules = "Jadwal praktik minimal satu.";
  } else {
    const slotPattern = /^([01]\d|2[0-3]):(00|30)$/;
    for (let i = 0; i < schedules.length; i++) {
      const { start_time, end_time } = schedules[i];
      if (!start_time || !end_time) {
        errors.schedules = `Jadwal ke-${i + 1}: jam mulai dan jam selesai wajib diisi.`;
        break;
      }
      if (!slotPattern.test(start_time) || !slotPattern.test(end_time)) {
        errors.schedules = `Jadwal ke-${i + 1}: jam harus kelipatan 30 menit (menit 00 atau 30).`;
        break;
      }
      if (end_time <= start_time) {
        errors.schedules = `Jadwal ke-${i + 1}: jam selesai harus setelah jam mulai.`;
        break;
      }
    }

    if (!errors.schedules) {
      const byDay = new Map();
      for (const s of schedules) {
        const list = byDay.get(s.day_of_week) || [];
        list.push(s);
        byDay.set(s.day_of_week, list);
      }
      for (const list of byDay.values()) {
        list.sort((a, b) => a.start_time.localeCompare(b.start_time));
        for (let i = 1; i < list.length; i++) {
          if (list[i].start_time < list[i - 1].end_time) {
            errors.schedules = "Jadwal pada hari yang sama tidak boleh bertumpuk.";
            break;
          }
        }
        if (errors.schedules) break;
      }
    }
  }

  if (!hasPhoto) errors.photo = "Foto dokter (PNG) wajib diunggah.";

  return errors;
}

// ===== Validasi form janji temu (aturan sama dengan backend: middleware/validateAppointment.js) =====

// Mengembalikan object error per kolom; object kosong berarti valid.
// today dan maxDate berformat YYYY-MM-DD.
export function validateAppointmentForm(form, { today, maxDate }) {
  const errors = {};

  // Nama diisi otomatis dari akun, tapi tetap diperiksa
  const nameError = validateName(form.name);
  if (nameError) errors.name = nameError;

  if (!form.doctor_id) errors.doctor_id = "Dokter wajib dipilih.";

  if (form.visit_date === "") errors.visit_date = "Tanggal wajib diisi.";
  else if (form.visit_date < today) errors.visit_date = "Tanggal tidak boleh yang sudah lewat.";
  else if (form.visit_date > maxDate) errors.visit_date = "Tanggal terlalu jauh (maksimal 60 hari ke depan).";

  if (!form.visit_time) errors.visit_time = "Jam wajib dipilih.";

  const complaint = form.complaint.trim();
  if (complaint === "") errors.complaint = "Keluhan wajib diisi.";
  else if (complaint.length < 5) errors.complaint = "Keluhan minimal 5 karakter.";
  else if (complaint.length > 1000) errors.complaint = "Keluhan maksimal 1000 karakter.";

  return errors;
}
