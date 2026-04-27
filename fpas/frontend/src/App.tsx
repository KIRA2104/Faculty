import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import InstitutionalCredits from '@/components/layout/InstitutionalCredits';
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

const ProtectedRoute = ({ children, allowedRoles }: { children: JSX.Element, allowedRoles?: string[] }) => {
  const { isAuthenticated, user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-white">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-academic-gold" />
      </div>
    );
  }
  
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  
  const userRole = user?.role?.toLowerCase();
  
  if (allowedRoles && userRole && !allowedRoles.includes(userRole)) {
    // Redirect to their own dashboard if they try to access another role's page
    const defaultPath = userRole === 'admin' ? '/admin/dashboard' :
                        userRole === 'dean' ? '/dean/dashboard' :
                        userRole === 'hod' ? '/hod/dashboard' : '/faculty/dashboard';
    return <Navigate to={defaultPath} replace />;
  }
  
  return children;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <InstitutionalCredits />
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/set-password" element={<SetPassword />} />
          
          <Route path="/faculty/dashboard" element={<ProtectedRoute allowedRoles={['faculty']}><FacultyDashboard /></ProtectedRoute>} />
          <Route path="/faculty/history" element={<ProtectedRoute allowedRoles={['faculty']}><FacultyHistory /></ProtectedRoute>} />
          <Route path="/faculty/guidelines" element={<ProtectedRoute allowedRoles={['faculty']}><FacultyGuidelines /></ProtectedRoute>} />
          <Route path="/faculty/archive/:id" element={<ProtectedRoute allowedRoles={['faculty']}><ArchivePortal /></ProtectedRoute>} />
          
          <Route path="/hod/dashboard" element={<ProtectedRoute allowedRoles={['hod', 'admin']}><HodDashboard /></ProtectedRoute>} />
          <Route path="/hod/review/:id" element={<ProtectedRoute allowedRoles={['hod', 'admin']}><HodReviewPortal /></ProtectedRoute>} />
          <Route path="/hod/analytics" element={<ProtectedRoute allowedRoles={['hod', 'admin']}><AuditTrail /></ProtectedRoute>} />
          <Route path="/hod/settings" element={<ProtectedRoute allowedRoles={['hod', 'admin']}><HodSettings /></ProtectedRoute>} />
          
          <Route path="/dean/dashboard" element={<ProtectedRoute allowedRoles={['dean', 'admin']}><DeanDashboard /></ProtectedRoute>} />
          <Route path="/dean/audit" element={<ProtectedRoute allowedRoles={['dean', 'admin']}><AuditTrail /></ProtectedRoute>} />
          <Route path="/dean/marks" element={<ProtectedRoute allowedRoles={['dean', 'admin']}><DeanMarks /></ProtectedRoute>} />
          <Route path="/dean/review/:id" element={<ProtectedRoute allowedRoles={['dean', 'admin']}><HodReviewPortal /></ProtectedRoute>} />
          
          <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/faculty" element={<ProtectedRoute allowedRoles={['admin']}><PersonnelRegistry /></ProtectedRoute>} />
          <Route path="/admin/cycles" element={<ProtectedRoute allowedRoles={['admin']}><CycleRegistry /></ProtectedRoute>} />
          <Route path="/admin/audit" element={<ProtectedRoute allowedRoles={['admin']}><AuditTrail /></ProtectedRoute>} />
          <Route path="/admin/kpi-master" element={<ProtectedRoute allowedRoles={['admin']}><KpiConfiguration /></ProtectedRoute>} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
