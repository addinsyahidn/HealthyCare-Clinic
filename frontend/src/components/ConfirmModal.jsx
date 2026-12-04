import { LoaderCircle } from "lucide-react";
import Modal from "./Modal.jsx";

// Jendela konfirmasi umum
export default function ConfirmModal({
  title,
  message,
  confirmText = "Ya, lanjutkan",
  danger = false,
  loading = false,
  onClose,
  onConfirm,
}) {
  return (
    <Modal title={title} size="max-w-sm" onClose={onClose}>
      <p className="text-sm text-slate-600 mt-2 text-center">{message}</p>

      <div className="modal-actions">
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          className="btn btn-outline flex-1 h-10"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className={`btn flex-1 h-10 ${danger ? "btn-red" : ""}`}
        >
          {loading ? <LoaderCircle className="animate-spin" size={20} /> : confirmText}
        </button>
      </div>
    </Modal>
  );
}
