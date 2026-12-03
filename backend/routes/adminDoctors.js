import { Router } from "express";
import {
  listAdmin,
  getAdmin,
  createDoctor,
  updateDoctor,
  setDoctorStatus,
} from "../controllers/doctorsController.js";
import { authenticate, authorize } from "../middleware/auth.js";
import uploadPhoto from "../middleware/uploadPhoto.js";
import validateDoctor from "../middleware/validateDoctor.js";

const router = Router();

// Semua route di sini khusus admin
router.use(authenticate, authorize("admin"));

router.get("/", listAdmin);
router.get("/:id", getAdmin);
router.post("/", uploadPhoto, validateDoctor("create"), createDoctor);
router.put("/:id", uploadPhoto, validateDoctor("update"), updateDoctor);
router.patch("/:id/status", setDoctorStatus);

export default router;
