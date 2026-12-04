import { Home } from "lucide-react";
import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="min-h-dvh flex flex-col justify-center items-center gap-4 px-5">
      <div className="flex flex-col gap-2 items-center text-center">
        <h1 className="text-8xl font-bold text-slate-900">404</h1>
        <p className="text-3xl font-bold text-slate-800">Halaman Tidak Ditemukan</p>
      </div>

      <Link className="inline-flex items-center gap-2 text-xl font-bold text-brand hover:underline" to="/">
        <span>Kembali ke beranda</span>
        <Home size={22} aria-hidden="true" />
      </Link>
    </div>
  );
}
