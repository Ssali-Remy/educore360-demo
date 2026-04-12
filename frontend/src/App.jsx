import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import AppLayout from './components/layout/AppLayout';
import Login from './pages/auth/Login';
import Dashboard from './pages/dashboard/Dashboard';
import FinancePage from './pages/finance/FinancePage';
import AttendancePage from './pages/attendance/AttendancePage';
import GradesPage from './pages/grades/GradesPage';
import TimetablePage from './pages/timetable/TimetablePage';
import StaffPage from './pages/staff/StaffPage';
import InventoryPage from './pages/inventory/InventoryPage';
import ReportsPage from './pages/reports/ReportsPage';
import NotificationsPage from './pages/notifications/NotificationsPage';
import SettingsPage from './pages/settings/SettingsPage';
import StudentsPage from './pages/students/StudentsPage';
import ParentFees from './pages/parent/ParentFees';
import ParentAttendance from './pages/parent/ParentAttendance';
import ParentAcademics from './pages/parent/ParentAcademics';
import MessagesPage from './pages/messages/MessagesPage';
import ClubsPage from './pages/clubs/ClubsPage';
import AdmissionsPage from './pages/admissions/AdmissionsPage';
import StaffAttendancePage from './pages/staff-attendance/StaffAttendancePage';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="min-h-screen bg-[#0F172A] flex items-center justify-center">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-slate-400 text-sm">Loading EduCore360...</p>
      </div>
    </div>
  );
  return user ? children : <Navigate to="/login" replace />;
}

function AppRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <Login />} />
      <Route path="/" element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="students" element={<StudentsPage />} />
        <Route path="finance/*" element={<FinancePage />} />
        <Route path="attendance" element={<AttendancePage />} />
        <Route path="grades" element={<GradesPage />} />
        <Route path="timetable" element={<TimetablePage />} />
        <Route path="staff" element={<StaffPage />} />
        <Route path="inventory" element={<InventoryPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="clubs" element={<ClubsPage />} />
        <Route path="admissions" element={<AdmissionsPage />} />
        <Route path="staff-attendance" element={<StaffAttendancePage />} />
        <Route path="parent/fees" element={<ParentFees />} />
        <Route path="parent/attendance" element={<ParentAttendance />} />
        <Route path="parent/academics" element={<ParentAcademics />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
