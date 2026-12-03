import { Router } from "express";
import {
  createAppointment,
  listMine,
  cancelAppointment,
} from "../controllers/appointmentsController.js";
import { authenticate, authorize } from "../middleware/auth.js";
import validateAppointment from "../middleware/validateAppointment.js";

const router = Router();

// Semua route khusus pasien
router.use(authenticate, authorize("patient"));

router.post("/", validateAppointment, createAppointment);
router.get("/me", listMine);
router.patch("/:id/cancel", cancelAppointment);

export default router;
