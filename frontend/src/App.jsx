import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SmartRideStateProvider } from './context/SmartRideStateContext.jsx';
import AdminDashboardPage from './pages/admin/AdminDashboardPage.jsx';
import AdminDispatchManagementPage from './pages/admin/AdminDispatchManagementPage.jsx';
import AdminLiveOperationsPage from './pages/admin/AdminLiveOperationsPage.jsx';
import AdminManageBusesPage from './pages/admin/AdminManageBusesPage.jsx';
import AdminManageDriversPage from './pages/admin/AdminManageDriversPage.jsx';
import AdminManageStudentsPage from './pages/admin/AdminManageStudentsPage.jsx';
import AdminNotificationsAlertsPage from './pages/admin/AdminNotificationsAlertsPage.jsx';
import AdminSettingsPage from './pages/admin/AdminSettingsPage.jsx';
import LoginPage from './pages/auth/LoginPage.jsx';
import DriverActiveTripPage from './pages/driver/DriverActiveTripPage.jsx';
import DriverDashboardPage from './pages/driver/DriverDashboardPage.jsx';
import DriverProfilePage from './pages/driver/DriverProfilePage.jsx';
import PickupCheckinPage from './pages/student/PickupCheckinPage.jsx';
import StudentDashboardPage from './pages/student/StudentDashboardPage.jsx';
import StudentNotificationsPage from './pages/student/StudentNotificationsPage.jsx';
import StudentProfilePage from './pages/student/StudentProfilePage.jsx';
import TrackBusPage from './pages/student/TrackBusPage.jsx';

export default function App() {
  return (
    <SmartRideStateProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<LoginPage />} />

          {/* Student Portal */}
          <Route path="/student" element={<Navigate to="/student/dashboard" replace />} />
          <Route path="/student/dashboard" element={<StudentDashboardPage />} />
          <Route path="/student/track-bus" element={<TrackBusPage />} />
          <Route path="/student/check-in" element={<PickupCheckinPage />} />
          <Route path="/student/notifications" element={<StudentNotificationsPage />} />
          <Route path="/student/profile" element={<StudentProfilePage />} />

          {/* Driver Portal */}
          <Route path="/driver" element={<Navigate to="/driver/dashboard" replace />} />
          <Route path="/driver/dashboard" element={<DriverDashboardPage />} />
          <Route path="/driver/active-trip" element={<DriverActiveTripPage />} />
          <Route path="/driver/profile" element={<DriverProfilePage />} />

          {/* Admin Portal (8 approved routes) */}
          <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          <Route path="/admin/live-operations" element={<AdminLiveOperationsPage />} />
          <Route path="/admin/dispatch" element={<AdminDispatchManagementPage />} />
          <Route path="/admin/buses" element={<AdminManageBusesPage />} />
          <Route path="/admin/drivers" element={<AdminManageDriversPage />} />
          <Route path="/admin/students" element={<AdminManageStudentsPage />} />
          <Route path="/admin/notifications" element={<AdminNotificationsAlertsPage />} />
          <Route path="/admin/settings" element={<AdminSettingsPage />} />

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </SmartRideStateProvider>
  );
}
