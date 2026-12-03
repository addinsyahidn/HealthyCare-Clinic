import { Router } from "express";
import rateLimit from "express-rate-limit";
import { register, login, me } from "../controllers/authController.js";
import { authenticate } from "../middleware/auth.js";
import validateRegister from "../middleware/validateRegister.js";

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Terlalu banyak percobaan masuk. Coba lagi dalam 15 menit." },
});

const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Terlalu banyak percobaan pendaftaran. Coba lagi dalam 15 menit." },
});

router.post("/register", registerLimiter, validateRegister, register);
router.post("/login", loginLimiter, login);
router.get("/me", authenticate, me);

export default router;
