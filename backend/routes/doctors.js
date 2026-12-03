import { Router } from "express";
import { listPublic, getPublic, getSlots } from "../controllers/doctorsController.js";

const router = Router();

// Publik: hanya dokter yang aktif
router.get("/", listPublic);
router.get("/:id/slots", getSlots);
router.get("/:id", getPublic);

export default router;
