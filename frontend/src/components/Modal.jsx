import { useEffect, useId, useRef } from "react";

// Pembungkus modal standar: Esc, klik overlay, kunci scroll body, dan atribut aksesibilitas.
export default function Modal({ title, headerExtra, onClose, children, size = "max-w-md" }) {
  const titleId = useId();
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onCloseRef.current?.();
    };
    const prev = document.body.style.overflow;
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, []);

  return (
    <div
      className="modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onCloseRef.current?.()}
    >
      <div
        className={`modal-box ${size}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        {headerExtra ? (
          <div className="flex items-center justify-between gap-3">
            <h2 id={titleId} className="modal-title">
              {title}
            </h2>
            {headerExtra}
          </div>
        ) : (
          <h2 id={titleId} className="modal-title text-center">
            {title}
          </h2>
        )}
        {children}
      </div>
    </div>
  );
}
