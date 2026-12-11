import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider, StatCardSkeleton, Skeleton } from './components/ui';
import { RouteProgress, Stagger, Reveal } from './components/motion';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './layouts/AppLayout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';
import AlertsPage from './pages/AlertsPage';
import NotificationsPage from './pages/NotificationsPage';
import NotFoundPage from './pages/NotFoundPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
const LandingPage = lazy(() => import('./pages/LandingPage'));
const CommodityDetailPage = lazy(() => import('./pages/CommodityDetailPage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));

function PageFallback() {
  return (
    <>
      <RouteProgress />
      <Stagger className="space-y-6" stagger={0.05}>
        <Reveal className="space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-8 w-64" />
        </Reveal>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Reveal>
            <StatCardSkeleton />
          </Reveal>
          <Reveal>
            <StatCardSkeleton />
          </Reveal>
          <Reveal>
            <StatCardSkeleton />
          </Reveal>
          <Reveal>
            <StatCardSkeleton />
          </Reveal>
        </div>
        <Reveal>
          <Skeleton className="h-80 w-full rounded-card" />
        </Reveal>
      </Stagger>
    </>
  );
}

function ProtectedAppRoute({ children, requireAdmin = false }) {
  return (
    <ProtectedRoute requireAdmin={requireAdmin}>
      <AppLayout>{children}</AppLayout>
    </ProtectedRoute>
  );
}

function HomeRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="min-h-dvh bg-bg" aria-hidden="true" />;
  }

  if (user) {
    return <Navigate to={user.role === 'admin' ? '/admin/dashboard' : '/dashboard'} replace />;
  }

  return (
    <Suspense fallback={<div className="min-h-dvh bg-bg" aria-hidden="true" />}>
      <LandingPage />
    </Suspense>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <Routes>
                {/* Public landing page on "/" for logged-out users; logged-in users redirect to dashboard */}
                <Route path="/" element={<HomeRoute />} />
                <Route path="/welcome" element={<HomeRoute />} />

                {/* Auth Routes */}
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

                {/* Main App Routes */}
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedAppRoute>
                      <DashboardPage />
                    </ProtectedAppRoute>
                  }
                />
                <Route
                  path="/commodities/:id"
                  element={
                    <ProtectedAppRoute>
                      <Suspense fallback={<PageFallback />}>
                        <CommodityDetailPage />
                      </Suspense>
                    </ProtectedAppRoute>
                  }
                />
                <Route
                  path="/alerts"
                  element={
                    <ProtectedAppRoute>
                      <AlertsPage />
                    </ProtectedAppRoute>
                  }
                />
                <Route
                  path="/notifications"
                  element={
                    <ProtectedAppRoute>
                      <NotificationsPage />
                    </ProtectedAppRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedAppRoute>
                      <ProfilePage />
                    </ProtectedAppRoute>
                  }
                />

                {/* Admin Routes */}
                <Route
                  path="/admin/dashboard"
                  element={
                    <ProtectedAppRoute requireAdmin>
                      <AdminDashboardPage />
                    </ProtectedAppRoute>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <ProtectedAppRoute requireAdmin>
                      <Suspense fallback={<PageFallback />}>
                        <AdminPage />
                      </Suspense>
                    </ProtectedAppRoute>
                  }
                />

                {/* Fallback Route */}
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}