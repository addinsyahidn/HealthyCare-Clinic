import { useState } from "react";
import placeholder from "../assets/doctor-placeholder.svg";

// Foto dokter dengan gambar pengganti: dipakai jika URL kosong
// atau gambar gagal dimuat (misalnya jaringan bermasalah)
export default function DoctorPhoto({ src, alt, className }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const showPlaceholder = !src || failedSrc === src;

  return (
    <img
      src={showPlaceholder ? placeholder : src}
      alt={alt}
      className={className}
      onError={() => setFailedSrc(src)}
    />
  );
}
