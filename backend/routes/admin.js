import { Router } from "express";
import {
  getSummary,
  listAppointments,
  listPatients,
  markCashPaid,
} from "../controllers/adminController.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = Router();

// Semua route di sini khusus admin
// (kelola dokter ada di routes/adminDoctors.js, dipasang di /api/admin/doctors)
router.use(authenticate, authorize("admin"));

router.get("/summary", getSummary);
router.get("/appointments", listAppointments);
router.get("/patients", listPatients);
router.patch("/payments/:id/paid", markCashPaid);

export default router;
