import { BrowserRouter, Routes, Route } from "react-router-dom";

import ProtectedRoute from "./components/ProtectedRoute.jsx";
import LandingPage from "./pages/LandingPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";

import Login from "./pages/auth/Login.jsx";
import RegisterPasien from "./pages/auth/RegisterPasien.jsx";

import AdminLayout from "./layouts/AdminLayout.jsx";
import AdminDashboard from "./pages/admin/AdminDashboard.jsx";
import DoctorList from "./pages/admin/DoctorList.jsx";
import DoctorForm from "./pages/admin/DoctorForm.jsx";
import AdminAppointments from "./pages/admin/AdminAppointments.jsx";
import AdminPatients from "./pages/admin/AdminPatients.jsx";

import DoctorLayout from "./layouts/DoctorLayout.jsx";
import DoctorHome from "./pages/doctor/DoctorHome.jsx";

import UserLayout from "./layouts/UserLayout.jsx";
import UserHome from "./pages/user/UserHome.jsx";
import AppointmentForm from "./pages/user/AppointmentForm.jsx";
import AppointmentHistory from "./pages/user/AppointmentHistory.jsx";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Halaman beranda publik */}
        <Route path="/" element={<LandingPage />} />

        {/* Tiga portal login terpisah (komponen Login yang sama) */}
        <Route path="/login" element={<Login portal="patient" />} />
        <Route path="/doctor/login" element={<Login portal="doctor" />} />
        <Route path="/admin/login" element={<Login portal="admin" />} />

        {/* Pendaftaran khusus pasien */}
        <Route path="/register" element={<RegisterPasien />} />

        {/* Halaman admin */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute role="admin">
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="doctors" element={<DoctorList />} />
          <Route path="doctors/new" element={<DoctorForm />} />
          <Route path="doctors/:id/edit" element={<DoctorForm />} />
          <Route path="appointments" element={<AdminAppointments />} />
          <Route path="patients" element={<AdminPatients />} />
        </Route>

        {/* Halaman dokter */}
        <Route
          path="/doctor"
          element={
            <ProtectedRoute role="doctor">
              <DoctorLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DoctorHome />} />
        </Route>

        {/* Halaman pasien */}
        <Route
          path="/user"
          element={
            <ProtectedRoute role="patient">
              <UserLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<UserHome />} />
          <Route path="appointments" element={<AppointmentHistory />} />
          <Route path="appointments/new" element={<AppointmentForm />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
