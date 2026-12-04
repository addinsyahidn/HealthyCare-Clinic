import jwt from "jsonwebtoken";

// Memeriksa JWT dari header "Authorization: Bearer <token>"
export function authenticate(req, res, next) {
  const header = req.headers.authorization || "";
  const [type, token] = header.split(" ");

  if (type !== "Bearer" || !token) {
    return res.status(401).json({ message: "Token tidak ditemukan." });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] }); // { id, role }
    next();
  } catch {
    return res
      .status(401)
      .json({ message: "Token tidak valid atau sudah kedaluwarsa." });
  }
}

// Hanya mengizinkan peran tertentu, misalnya authorize("admin", "doctor")
export function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return res.status(403).json({ message: "Anda tidak memiliki akses." });
    }
    next();
  };
}
