import { useNavigate } from "react-router-dom";
import ClinicLandingSections from "../../components/ClinicLandingSections.jsx";
import { getSession } from "../../utils/auth.js";

export default function UserHome() {
  const navigate = useNavigate();
  const session = getSession();

  // Tombol "Buat Janji" langsung pindah ke form (dengan dokter terpilih bila ada)
  function handleBook(doctor) {
    navigate(doctor ? `/user/appointments/new?doctor=${doctor.id}` : "/user/appointments/new");
  }

  return (
    <ClinicLandingSections
      greeting={`Selamat datang, ${session?.user.name}. Pilih dokter lalu buat janji temu.`}
      onBook={handleBook}
    />
  );
}
