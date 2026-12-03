import crypto from "crypto";
import getSupabase from "../supabaseClient.js";

const BUCKET = () => process.env.SUPABASE_BUCKET || "doctor-photos";

// Mengunggah foto PNG ke bucket dan mengembalikan URL publiknya
export async function uploadDoctorPhoto(buffer) {
  const supabase = getSupabase();
  const path = `doctors/${crypto.randomUUID()}.png`;

  const { error } = await supabase.storage
    .from(BUCKET())
    .upload(path, buffer, { contentType: "image/png", upsert: false });

  if (error) throw new Error(`Upload foto gagal: ${error.message}`);

  return supabase.storage.from(BUCKET()).getPublicUrl(path).data.publicUrl;
}

// Menghapus foto lama dari bucket berdasarkan URL publiknya.
// Kegagalan hanya dicatat, supaya tidak menggagalkan proses utama.
export async function deleteDoctorPhoto(url) {
  if (!url) return;

  try {
    const marker = `/${BUCKET()}/`;
    const index = url.indexOf(marker);
    if (index === -1) return;

    const path = url.slice(index + marker.length);
    await getSupabase().storage.from(BUCKET()).remove([path]);
  } catch (error) {
    console.error("Gagal menghapus foto lama:", error.message);
  }
}
