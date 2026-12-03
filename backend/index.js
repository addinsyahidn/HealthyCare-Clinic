import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import helmet from "helmet";
import pool from "./db.js";
import authRoutes from "./routes/auth.js";
import doctorRoutes from "./routes/doctors.js";
import adminDoctorRoutes from "./routes/adminDoctors.js";
import specializationRoutes from "./routes/specializations.js";
import appointmentRoutes from "./routes/appointments.js";
import doctorAppointmentRoutes from "./routes/doctorAppointments.js";
import paymentRoutes from "./routes/payments.js";
import adminRoutes from "./routes/admin.js";
import errorHandler from "./middleware/errorHandler.js";

dotenv.config();

if (!process.env.JWT_SECRET) {
  console.error("FATAL: JWT_SECRET belum diisi di .env.");
  process.exit(1);
}

const app = express();
if (process.env.VERCEL) app.set("trust proxy", 1);
const PORT = process.env.PORT || 3000;

const allowedOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map((url) => url.trim())
  .filter(Boolean);

if (allowedOrigins.length === 0) {
  console.warn("PERINGATAN: CLIENT_URL belum diisi di .env, permintaan lintas-origin akan ditolak.");
}

app.use(helmet());
app.use(
  cors({
    origin: allowedOrigins.length > 0 ? allowedOrigins : false,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  }),
);
app.use(express.json());

// Check server + database connection --> http://localhost:3000/api/health
app.get("/api/health", async (req, res) => {
  const result = await pool.query(
    "SELECT now() AS server_time, (SELECT COUNT(*) FROM public.specializations) AS specializations",
  );

  res.status(200).json({
    message: "Server dan database aktif.",
    data: result.rows[0],
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/specializations", specializationRoutes);
app.use("/api/doctors", doctorRoutes);
app.use("/api/admin/doctors", adminDoctorRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/doctor-appointments", doctorAppointmentRoutes);
app.use("/api/payments", paymentRoutes);

app.use((req, res) => {
  res.status(404).json({ message: "Endpoint tidak ditemukan." });
});

// Harus paling akhir, setelah semua route
app.use(errorHandler);

if (!process.env.VERCEL) {
  app.listen(PORT, () =>
    console.log(
      new Date().toLocaleTimeString() + `: Server berjalan di PORT ${PORT}...`,
    ),
  );
}

export default app;
