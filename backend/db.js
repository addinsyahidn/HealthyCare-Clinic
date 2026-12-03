import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;

const sslConfig = process.env.DB_SSL_CA
  ? { ca: process.env.DB_SSL_CA }
  : { rejectUnauthorized: false };

const pool = new Pool({
  connectionString: process.env.DATABASE_CONNECTION_STRING,
  ssl: sslConfig,
});

pool.on("error", (err) => {
  console.error("Kesalahan pool database:", err);
});

export default pool;
