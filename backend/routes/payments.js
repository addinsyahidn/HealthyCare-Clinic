import { Router } from "express";
import { createPayment } from "../controllers/paymentsController.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = Router();

// Khusus pasien
router.use(authenticate, authorize("patient"));

router.post("/", createPayment);

export default router;
