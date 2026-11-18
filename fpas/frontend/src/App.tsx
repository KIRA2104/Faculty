import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import InstitutionalCredits from '@/components/layout/InstitutionalCredits';
const Login = lazy(() => import('./pages/Login'));
const FacultyDashboard = lazy(() => import('./pages/faculty/Dashboard'));
const FacultyHistory = lazy(() => import('./pages/faculty/History'));
const FacultyGuidelines = lazy(() => import('./pages/faculty/Guidelines'));
const ArchivePortal = lazy(() => import('./pages/faculty/ArchivePortal'));
const HodDashboard = lazy(() => import('./pages/hod/Dashboard'));
const HodReviewPortal = lazy(() => import('./pages/hod/ReviewPortal'));
const DeanDashboard = lazy(() => import('./pages/dean/Dashboard'));
const AuditTrail = lazy(() => import('./pages/dean/AuditTrail'));
const AdminDashboard = lazy(() => import('./pages/admin/Dashboard'));
const PersonnelRegistry = lazy(() => import('./pages/admin/PersonnelRegistry'));
const KpiConfiguration = lazy(() => import('./pages/admin/KpiConfiguration'));
const CycleRegistry = lazy(() => import('./pages/admin/CycleRegistry'));
const SetPassword = lazy(() => import('./pages/SetPassword'));
const HodSettings = lazy(() => import('./pages/hod/Settings'));
const DeanMarks = lazy(() => import('./pages/dean/Marks'));
const AdminSecuritySettings = lazy(() => import('./pages/admin/SecuritySettings'));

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
        <Suspense fallback={<div className="h-screen w-full flex items-center justify-center bg-white"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-academic-gold" /></div>}>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/set-password" element={<SetPassword />} />
          
          <Route path="/faculty/dashboard" element={<ProtectedRoute allowedRoles={['faculty']}><FacultyDashboard /></ProtectedRoute>} />
          <Route path="/faculty/history" element={<ProtectedRoute allowedRoles={['faculty']}><FacultyHistory /></ProtectedRoute>} />
          <Route path="/faculty/guidelines" element={<ProtectedRoute allowedRoles={['faculty']}><FacultyGuidelines /></ProtectedRoute>} />
          <Route path="/faculty/archive/:id" element={<ProtectedRoute allowedRoles={['faculty']}><ArchivePortal /></ProtectedRoute>} />
          
          <Route path="/hod/dashboard" element={<ProtectedRoute allowedRoles={['hod']}><HodDashboard /></ProtectedRoute>} />
          <Route path="/hod/review/:id" element={<ProtectedRoute allowedRoles={['hod']}><HodReviewPortal /></ProtectedRoute>} />
          <Route path="/hod/analytics" element={<ProtectedRoute allowedRoles={['hod']}><AuditTrail /></ProtectedRoute>} />
          <Route path="/hod/settings" element={<ProtectedRoute allowedRoles={['hod']}><HodSettings /></ProtectedRoute>} />
          
          <Route path="/dean/dashboard" element={<ProtectedRoute allowedRoles={['dean']}><DeanDashboard /></ProtectedRoute>} />
          <Route path="/dean/audit" element={<ProtectedRoute allowedRoles={['dean']}><AuditTrail /></ProtectedRoute>} />
          <Route path="/dean/marks" element={<ProtectedRoute allowedRoles={['dean']}><DeanMarks /></ProtectedRoute>} />
          <Route path="/dean/review/:id" element={<ProtectedRoute allowedRoles={['dean']}><HodReviewPortal /></ProtectedRoute>} />
          
          <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/faculty" element={<ProtectedRoute allowedRoles={['admin']}><PersonnelRegistry /></ProtectedRoute>} />
          <Route path="/admin/cycles" element={<ProtectedRoute allowedRoles={['admin']}><CycleRegistry /></ProtectedRoute>} />
          <Route path="/admin/audit" element={<ProtectedRoute allowedRoles={['admin']}><AuditTrail /></ProtectedRoute>} />
          <Route path="/admin/kpi-master" element={<ProtectedRoute allowedRoles={['admin']}><KpiConfiguration /></ProtectedRoute>} />
          <Route path="/admin/security" element={<ProtectedRoute allowedRoles={['admin']}><AdminSecuritySettings /></ProtectedRoute>} />
        </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
