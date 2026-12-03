import { AlertCircle, Ghost, LoaderCircle } from "lucide-react";

// Tampilan status saat mengambil data: loading, error, atau kosong.
// Mengembalikan null jika tidak ada yang perlu ditampilkan.
export default function LoadingState({
  loading,
  error,
  empty,
  emptyText = "Belum ada data.",
  loadingText = "Mengambil data...",
  onRetry,
}) {
  if (loading) {
    return (
      <div className="flex flex-col gap-2 items-center py-16 text-slate-600">
        <LoaderCircle size={48} className="animate-spin" />
        <p className="text-lg font-medium">{loadingText}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col gap-2 items-center py-16 text-center text-slate-600">
        <AlertCircle size={48} className="text-red-500" />
        <p className="text-lg font-medium">{error}</p>
        {onRetry && (
          <button type="button" onClick={onRetry} className="btn mt-2">
            Coba lagi
          </button>
        )}
      </div>
    );
  }

  if (empty) {
    return (
      <div className="flex flex-col gap-2 items-center py-16 text-slate-500">
        <Ghost size={48} className="animate-pulse" />
        <p className="text-lg font-medium">{emptyText}</p>
      </div>
    );
  }

  return null;
}
