import { Router } from "express";
import { listSpecializations } from "../controllers/specializationsController.js";

const router = Router();

router.get("/", listSpecializations);

export default router;
