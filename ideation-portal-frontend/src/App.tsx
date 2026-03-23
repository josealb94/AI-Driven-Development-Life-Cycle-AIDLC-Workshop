import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore, UserRole } from './store/auth-store';

// Module placeholders — implemented in domain units
const LoginPage = React.lazy(() => import('./modules/auth/LoginPage'));
const IdeaFeedPage = React.lazy(() => import('./modules/ideas/IdeaFeedPage'));
const IdeaSubmitPage = React.lazy(() => import('./modules/ideas/IdeaSubmitPage'));
const IdeaDetailPage = React.lazy(() => import('./modules/ideas/IdeaDetailPage'));
const EvaluationPage = React.lazy(() => import('./modules/evaluation/EvaluationPage'));
const DashboardPage = React.lazy(() => import('./modules/dashboard/DashboardPage'));
const AnalyticsPage = React.lazy(() => import('./modules/analytics/AnalyticsPage'));
const RecognitionPage = React.lazy(() => import('./modules/recognition/RecognitionPage'));
const AdminPage = React.lazy(() => import('./modules/admin/AdminPage'));

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps): React.ReactElement {
  const { isAuthenticated, user } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

export default function App(): React.ReactElement {
  return (
    <BrowserRouter>
      <React.Suspense fallback={<div>Loading...</div>}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route path="/" element={<ProtectedRoute><IdeaFeedPage /></ProtectedRoute>} />
          <Route path="/ideas/new" element={<ProtectedRoute><IdeaSubmitPage /></ProtectedRoute>} />
          <Route path="/ideas/:ideaId" element={<ProtectedRoute><IdeaDetailPage /></ProtectedRoute>} />
          <Route path="/ideas/:ideaId/edit" element={<ProtectedRoute><IdeaSubmitPage /></ProtectedRoute>} />
          <Route path="/recognition" element={<ProtectedRoute><RecognitionPage /></ProtectedRoute>} />

          <Route path="/evaluation" element={
            <ProtectedRoute allowedRoles={['panel_member', 'admin']}>
              <EvaluationPage />
            </ProtectedRoute>
          } />
          <Route path="/dashboard" element={
            <ProtectedRoute allowedRoles={['panel_member', 'admin']}>
              <DashboardPage />
            </ProtectedRoute>
          } />
          <Route path="/analytics" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AnalyticsPage />
            </ProtectedRoute>
          } />
          <Route path="/admin/*" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminPage />
            </ProtectedRoute>
          } />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </React.Suspense>
    </BrowserRouter>
  );
}
