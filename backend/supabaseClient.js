import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

let client = null;

// Klien dibuat saat pertama kali dipakai, supaya server tetap bisa jalan
// walaupun SUPABASE_URL / SUPABASE_SECRET_KEY belum diisi di .env.
// Dipakai HANYA untuk Supabase Storage (foto dokter).
export default function getSupabase() {
  if (!client) {
    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) {
      throw new Error("SUPABASE_URL dan SUPABASE_SECRET_KEY belum diisi di .env");
    }
    client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
      auth: { persistSession: false },
    });
  }
  return client;
}
