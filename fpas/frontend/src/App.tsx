import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import FacultyDashboard from './pages/faculty/Dashboard';
import FacultyHistory from './pages/faculty/History';
import FacultyGuidelines from './pages/faculty/Guidelines';
import ArchivePortal from './pages/faculty/ArchivePortal';
import HodDashboard from './pages/hod/Dashboard';
import HodReviewPortal from './pages/hod/ReviewPortal';
import DeanDashboard from './pages/dean/Dashboard';
import AuditTrail from './pages/dean/AuditTrail';
import AdminDashboard from './pages/admin/Dashboard';
import PersonnelRegistry from './pages/admin/PersonnelRegistry';
import KpiConfiguration from './pages/admin/KpiConfiguration';
import CycleRegistry from './pages/admin/CycleRegistry';
import SetPassword from './pages/SetPassword';
import HodSettings from './pages/hod/Settings';
import DeanMarks from './pages/dean/Marks';

const ProtectedRoute = ({ children }: { children: JSX.Element }) => {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/set-password" element={<SetPassword />} />
          
          <Route path="/faculty/dashboard" element={<ProtectedRoute><FacultyDashboard /></ProtectedRoute>} />
          <Route path="/faculty/history" element={<ProtectedRoute><FacultyHistory /></ProtectedRoute>} />
          <Route path="/faculty/guidelines" element={<ProtectedRoute><FacultyGuidelines /></ProtectedRoute>} />
          <Route path="/faculty/archive/:id" element={<ProtectedRoute><ArchivePortal /></ProtectedRoute>} />
          <Route path="/hod/dashboard" element={<ProtectedRoute><HodDashboard /></ProtectedRoute>} />
          <Route path="/hod/review/:id" element={<ProtectedRoute><HodReviewPortal /></ProtectedRoute>} />
          <Route path="/hod/analytics" element={<ProtectedRoute><AuditTrail /></ProtectedRoute>} />
          <Route path="/hod/settings" element={<ProtectedRoute><HodSettings /></ProtectedRoute>} />
          <Route path="/dean/dashboard" element={<ProtectedRoute><DeanDashboard /></ProtectedRoute>} />
          <Route path="/dean/audit" element={<ProtectedRoute><AuditTrail /></ProtectedRoute>} />
          <Route path="/dean/marks" element={<ProtectedRoute><DeanMarks /></ProtectedRoute>} />
          <Route path="/dean/review/:id" element={<ProtectedRoute><HodReviewPortal /></ProtectedRoute>} />
          <Route path="/admin/dashboard" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/faculty" element={<ProtectedRoute><PersonnelRegistry /></ProtectedRoute>} />
          <Route path="/admin/cycles" element={<ProtectedRoute><CycleRegistry /></ProtectedRoute>} />
          <Route path="/admin/kpi-master" element={<ProtectedRoute><KpiConfiguration /></ProtectedRoute>} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
