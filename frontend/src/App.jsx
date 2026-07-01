import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import StaffDashboard from './pages/staff/StaffDashboard';
import DoctorDashboard from './pages/doctor/DoctorDashboard';
import PatientDashboard from './pages/patient/PatientDashboard';
import PatientAITest from './pages/patient/PatientAITest';
import PatientAIHistory from './pages/patient/PatientAIHistory';
import PatientBook from './pages/patient/PatientBook';
import PatientAppointments from './pages/patient/PatientAppointments';
import PatientMedicalRecords from './pages/patient/PatientMedicalRecords';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Admin */}
          <Route path="/admin/dashboard" element={
            <ProtectedRoute allowedRoles={['ADMIN']}><AdminDashboard /></ProtectedRoute>
          } />

          {/* Staff */}
          <Route path="/staff/dashboard" element={
            <ProtectedRoute allowedRoles={['STAFF']}><StaffDashboard /></ProtectedRoute>
          } />

          {/* Doctor */}
          <Route path="/doctor/dashboard" element={
            <ProtectedRoute allowedRoles={['DOCTOR']}><DoctorDashboard /></ProtectedRoute>
          } />


          {/* Patient */}
          <Route path="/patient/dashboard" element={
            <ProtectedRoute allowedRoles={['PATIENT']}><PatientDashboard /></ProtectedRoute>
          } />
          <Route path="/patient/ai-test" element={
            <ProtectedRoute allowedRoles={['PATIENT']}><PatientAITest /></ProtectedRoute>
          } />
          <Route path="/patient/ai-history" element={
            <ProtectedRoute allowedRoles={['PATIENT']}><PatientAIHistory /></ProtectedRoute>
          } />
          <Route path="/patient/book" element={
            <ProtectedRoute allowedRoles={['PATIENT']}><PatientBook /></ProtectedRoute>
          } />
          <Route path="/patient/appointments" element={
            <ProtectedRoute allowedRoles={['PATIENT']}><PatientAppointments /></ProtectedRoute>
          } />
          <Route path="/patient/medical-records" element={
            <ProtectedRoute allowedRoles={['PATIENT']}><PatientMedicalRecords /></ProtectedRoute>
          } />

          {/* Default redirect */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
