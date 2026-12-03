import { Router } from "express";
import {
  listAppointments,
  getSummary,
  changeStatus,
} from "../controllers/doctorAppointmentsController.js";
import { authenticate, authorize } from "../middleware/auth.js";
import requireActiveDoctor from "../middleware/requireActiveDoctor.js";

const router = Router();

// Semua route di sini khusus dokter yang masih aktif
router.use(authenticate, authorize("doctor"), requireActiveDoctor);

router.get("/", listAppointments);
router.get("/summary", getSummary);
router.patch("/:id/status", changeStatus);

export default router;
