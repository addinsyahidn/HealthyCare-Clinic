import { isRealDate } from "../utils/clinicTime.js";

// periksa bentuk data janji. butuh database (jadwal dokter, slot kosong, tanggal lewat) diperiksa di controller.
export default function validateAppointment(req, res, next) {
  const body = req.body || {};
  const errors = {};

  const doctorId = Number(body.doctor_id);
  if (!Number.isSafeInteger(doctorId) || doctorId < 1) {
    errors.doctor_id = "Dokter wajib dipilih.";
  }

  const visitDate = String(body.visit_date ?? "").trim();
  if (visitDate === "") errors.visit_date = "Tanggal wajib diisi.";
  else if (!isRealDate(visitDate)) errors.visit_date = "Tanggal tidak valid.";

  // Slot tetap 30 menit: menit harus 00 atau 30
  const visitTime = String(body.visit_time ?? "").trim();
  if (visitTime === "") errors.visit_time = "Jam wajib dipilih.";
  else if (!/^([01]\d|2[0-3]):(00|30)$/.test(visitTime)) errors.visit_time = "Jam tidak valid.";

  const complaint = String(body.complaint ?? "").trim();
  if (complaint === "") errors.complaint = "Keluhan wajib diisi.";
  else if (complaint.length < 5) errors.complaint = "Keluhan minimal 5 karakter.";
  else if (complaint.length > 1000) errors.complaint = "Keluhan maksimal 1000 karakter.";

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ message: "Data tidak valid.", errors });
  }

  req.appointmentData = {
    doctor_id: doctorId,
    visit_date: visitDate,
    visit_time: visitTime,
    complaint,
  };
  next();
}
