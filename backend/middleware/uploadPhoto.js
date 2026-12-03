import multer from "multer";

// File ditahan di memori lalu diteruskan ke Supabase Storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 }, // maksimal 2 MB
  fileFilter: (req, file, cb) => {
    const isPng =
      file.mimetype === "image/png" && file.originalname.toLowerCase().endsWith(".png");
    if (!isPng) return cb(new Error("FOTO_BUKAN_PNG"));
    cb(null, true);
  },
});

// Kolom file di form harus bernama "photo"
export default function uploadPhoto(req, res, next) {
  upload.single("photo")(req, res, (error) => {
    if (!error) return next();

    let message = "Foto gagal diunggah.";
    if (error.code === "LIMIT_FILE_SIZE") message = "Ukuran foto maksimal 2 MB.";
    else if (error.message === "FOTO_BUKAN_PNG") message = "Foto harus berformat PNG.";

    return res.status(400).json({ message, errors: { photo: message } });
  });
}
