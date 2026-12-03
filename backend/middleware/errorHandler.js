// Penangkap error terakhir: semua error yang lolos dijawab sebagai JSON,
// tanpa membocorkan detail server (nama file, stack trace) ke pengguna.
export default function errorHandler(err, req, res, next) {
  // Error dari parser body (JSON rusak, body terlalu besar), statusnya 4xx
  if (err.status && err.status >= 400 && err.status < 500) {
    const message =
      err.type === "entity.parse.failed"
        ? "Format JSON tidak valid."
        : "Permintaan tidak valid.";
    return res.status(err.status).json({ message });
  }

  console.error("Kesalahan server:", err);
  res.status(500).json({ message: "Terjadi kesalahan internal." });
}
