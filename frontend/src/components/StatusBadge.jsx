import { statusLabel } from "../utils/labels.js";
import "../styles/layout.css";

// Lencana status janji, dengan warna sesuai status
export default function StatusBadge({ status }) {
  return (
    <span className={`badge status-${status.replace("_", "-")}`}>
      {statusLabel(status)}
    </span>
  );
}
