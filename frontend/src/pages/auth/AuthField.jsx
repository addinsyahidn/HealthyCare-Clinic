import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

// Satu kolom form: label + input + pesan error.
// Jika type="password", otomatis ada tombol lihat/sembunyikan.
export default function AuthField({
  label,
  name,
  type = "text",
  value,
  onChange,
  onBlur,
  error,
  ...rest
}) {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";

  return (
    <div className="auth-field">
      <label htmlFor={name} className="label">
        {label}
      </label>

      <div className="auth-input-wrap">
        <input
          id={name}
          name={name}
          type={isPassword && show ? "text" : type}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          aria-invalid={error ? "true" : undefined}
          className={`auth-input ${isPassword ? "auth-input-password" : ""} ${error ? "auth-input-error" : ""}`}
          {...rest}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((prev) => !prev)}
            className="auth-toggle"
            aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
          >
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>

      {error && <span className="auth-error">{error}</span>}
    </div>
  );
}
