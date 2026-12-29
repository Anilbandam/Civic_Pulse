import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { NotificationProvider } from '../features/notifications/NotificationContext';
import AppLayout from '../components/layouts/AppLayout';
import { Skeleton } from '../components/common/ui';
import { HOME_BY_ROLE } from '../constants';
import { ProtectedRoute, withRole } from './ProtectedRoute';
import AuthPage from '../pages/auth/AuthPage';
import NotFound from '../pages/NotFound';

const CitizenDashboard = withRole(lazy(() => import('../pages/citizen/Dashboard')), 'citizen');
const ReportIssue = withRole(lazy(() => import('../pages/citizen/ReportIssue')), 'citizen');
const Board = withRole(lazy(() => import('../pages/admin/KanbanBoard')), 'admin');
const Analytics = withRole(lazy(() => import('../pages/admin/Analytics')), 'admin');
const Assignments = withRole(lazy(() => import('../pages/officer/Assignments')), 'officer');
const Explorer = lazy(() => import('../pages/Explorer'));
const CityMap = lazy(() => import('../pages/CityMap'));
const ComplaintDetails = lazy(() => import('../pages/ComplaintDetails'));
const Notifications = lazy(() => import('../pages/Notifications'));
const Settings = lazy(() => import('../pages/Settings'));

function Home() {
  const { user } = useAuth();
  return <Navigate to={HOME_BY_ROLE[user.role]} replace />;
}

export default function AppRoutes() {
  const { user } = useAuth();
  return (
    <Suspense fallback={<main><Skeleton /></main>}>
      <Routes>
        <Route path="/login" element={<AuthPage key="login" mode="login" />} />
        <Route path="/register" element={<AuthPage key="register" mode="register" />} />
        <Route element={<ProtectedRoute><NotificationProvider key={user?.id}><AppLayout /></NotificationProvider></ProtectedRoute>}>
          <Route index element={<Home />} />
          <Route path="citizen" element={<CitizenDashboard />} />
          <Route path="report" element={<ReportIssue />} />
          <Route path="admin" element={<Board />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="officer" element={<Assignments />} />
          <Route path="complaints" element={<Explorer />} />
          <Route path="complaints/:id" element={<ComplaintDetails />} />
          <Route path="map" element={<CityMap />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="settings" element={<Settings />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
