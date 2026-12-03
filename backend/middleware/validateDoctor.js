const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const TIME = /^([01]\d|2[0-3]):(00|30)$/;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

// expertise dan schedules dikirim sebagai teks JSON lewat FormData
function parseList(value) {
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

// mode = "create" atau "update". Hasil bersih disimpan di req.doctorData
export default function validateDoctor(mode) {
  return (req, res, next) => {
    const body = req.body || {};
    const errors = {};

    const fullName = String(body.full_name ?? "").trim().replace(/\s+/g, " ");
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const phone = String(body.phone ?? "").replace(/[\s-]/g, "");
    const education = String(body.education ?? "").trim();
    const about = String(body.about ?? "").trim();

    // Nama: wajib, tanpa angka (boleh titik, koma, tanda hubung untuk gelar)
    if (fullName === "") errors.full_name = "Nama dokter wajib diisi.";
    else if (!/^[\p{L}][\p{L}\s.,'-]*$/u.test(fullName)) {
      errors.full_name = "Nama tidak boleh mengandung angka.";
    } else if (fullName.length < 3) errors.full_name = "Nama minimal 3 karakter.";
    else if (fullName.length > 100) errors.full_name = "Nama maksimal 100 karakter.";

    if (email === "") errors.email = "Email wajib diisi.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Format email tidak valid.";
    else if (email.length > 150) errors.email = "Email maksimal 150 karakter.";

    // Password wajib saat tambah; saat ubah hanya jika ingin diganti
    if (mode === "create" || password !== "") {
      if (password === "") errors.password = "Password wajib diisi.";
      else if (password.length < 8) errors.password = "Password minimal 8 karakter.";
      else if (Buffer.byteLength(password, "utf8") > 72) {
        errors.password = "Password terlalu panjang (maksimal 72 byte).";
      }
    }

    if (phone === "") errors.phone = "Nomor telepon wajib diisi.";
    else if (!/^(\+62|62|0)8\d{8,12}$/.test(phone)) {
      errors.phone = "Nomor telepon tidak valid (contoh: 081234567890).";
    }

    const specializationId = Number(body.specialization_id);
    if (!Number.isInteger(specializationId) || specializationId < 1) {
      errors.specialization_id = "Spesialisasi wajib dipilih.";
    }

    const experienceRaw = String(body.experience_years ?? "").trim();
    const experience = Number(experienceRaw);
    if (experienceRaw === "" || !Number.isInteger(experience) || experience < 0 || experience > 70) {
      errors.experience_years = "Pengalaman harus berupa angka bulat 0 sampai 70.";
    }

    if (education === "") errors.education = "Pendidikan wajib diisi.";
    else if (education.length > 150) errors.education = "Pendidikan maksimal 150 karakter.";

    if (about === "") errors.about = "Deskripsi dokter wajib diisi.";

    const feeRaw = String(body.consultation_fee ?? "").trim();
    const fee = Number(feeRaw);
    if (feeRaw === "" || !Number.isFinite(fee) || fee < 0 || fee > 99999999) {
      errors.consultation_fee = "Tarif harus berupa angka 0 sampai 99.999.999.";
    }

    // Bidang penanganan
    let expertise = parseList(body.expertise);
    if (!expertise) {
      errors.expertise = "Bidang penanganan tidak valid.";
    } else {
      const seen = new Set();
      expertise = expertise
        .map((item) => String(item).trim())
        .filter((item) => {
          const key = item.toLowerCase();
          if (item === "" || seen.has(key)) return false;
          seen.add(key);
          return true;
        });

      if (expertise.length === 0) errors.expertise = "Minimal satu bidang penanganan.";
      else if (expertise.length > 10) errors.expertise = "Maksimal 10 bidang penanganan.";
      else if (expertise.some((item) => item.length > 80)) {
        errors.expertise = "Tiap bidang maksimal 80 karakter.";
      }
    }

    // Jadwal praktik (slot 30 menit dan tidak bertumpuk di hari yang sama)
    const schedules = parseList(body.schedules);
    if (!schedules || schedules.length === 0) {
      errors.schedules = "Jadwal praktik minimal satu.";
    } else {
      for (let i = 0; i < schedules.length; i++) {
        const s = schedules[i] || {};
        if (!DAYS.includes(s.day_of_week)) {
          errors.schedules = `Jadwal ke-${i + 1}: hari tidak valid.`;
        } else if (!TIME.test(s.start_time) || !TIME.test(s.end_time)) {
          errors.schedules = `Jadwal ke-${i + 1}: jam harus kelipatan 30 menit (menit 00 atau 30).`;
        } else if (s.end_time <= s.start_time) {
          errors.schedules = `Jadwal ke-${i + 1}: jam selesai harus setelah jam mulai.`;
        }
        if (errors.schedules) break;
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

    // Foto: wajib saat tambah, isinya harus benar-benar PNG (cek tanda file)
    if (req.file) {
      if (!req.file.buffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
        errors.photo = "File bukan gambar PNG yang valid.";
      }
    } else if (mode === "create") {
      errors.photo = "Foto dokter (PNG) wajib diunggah.";
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ message: "Data tidak valid.", errors });
    }

    req.doctorData = {
      full_name: fullName,
      email,
      password,
      phone,
      specialization_id: specializationId,
      experience_years: experience,
      education,
      about,
      consultation_fee: fee,
      expertise,
      schedules: schedules.map((s) => ({
        day_of_week: s.day_of_week,
        start_time: s.start_time,
        end_time: s.end_time,
      })),
    };
    next();
  };
}
