// Validates and cleans the patient registration body
export default function validateRegister(req, res, next) {
  const body = req.body || {};
  const errors = {};

  const fullName = String(body.full_name ?? "").trim().replace(/\s+/g, " ");
  const email = String(body.email ?? "").trim().toLowerCase();
  const phone = String(body.phone ?? "").replace(/[\s-]/g, "");
  const password = String(body.password ?? "");

  // Name: required, no digits or symbols
  if (fullName === "") {
    errors.full_name = "Nama lengkap wajib diisi.";
  } else if (!/^[\p{L}][\p{L}\s.'-]*$/u.test(fullName)) {
    errors.full_name = "Nama tidak boleh mengandung angka atau simbol.";
  } else if (fullName.length < 3) {
    errors.full_name = "Nama minimal 3 karakter.";
  } else if (fullName.length > 100) {
    errors.full_name = "Nama maksimal 100 karakter.";
  }

  if (email === "") {
    errors.email = "Email wajib diisi.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Format email tidak valid (contoh: nama@email.com).";
  } else if (email.length > 150) {
    errors.email = "Email maksimal 150 karakter.";
  }

  if (phone === "") {
    errors.phone = "Nomor telepon wajib diisi.";
  } else if (!/^(\+62|62|0)8\d{8,12}$/.test(phone)) {
    errors.phone = "Nomor telepon tidak valid (contoh: 081234567890).";
  }

  if (password === "") {
    errors.password = "Password wajib diisi.";
  } else if (password.length < 8) {
    errors.password = "Password minimal 8 karakter.";
  } else if (Buffer.byteLength(password, "utf8") > 72) {
    errors.password = "Password terlalu panjang (maksimal 72 byte).";
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ message: "Data tidak valid.", errors });
  }

  req.body = { full_name: fullName, email, phone, password };
  next();
}
