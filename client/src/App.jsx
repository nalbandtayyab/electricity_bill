import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { Layout } from './components/Layout';
import { Login, Register } from './pages/Auth';
import { MeterLanding } from './pages/MeterLanding';
import { Dashboard } from './pages/Dashboard';
import { NewPeriod } from './pages/NewPeriod';
import { PeriodDetail } from './pages/PeriodDetail';
import { History } from './pages/History';
import { AdminDashboard } from './pages/AdminDashboard';
import { AdminUserDetail } from './pages/AdminUserDetail';
import { ContactUs } from './pages/ContactUs';
import { Loader2 } from 'lucide-react';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-meter-black flex flex-col items-center justify-center gap-2">
        <Loader2 size={32} className="animate-spin text-meter-green" />
        <span className="text-sm font-semibold text-meter-text-dim">
          Verifying session...
        </span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Layout>{children}</Layout>;
};

const AdminRoute = ({ children }) => {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-meter-black flex flex-col items-center justify-center gap-2">
        <Loader2 size={32} className="animate-spin text-meter-green" />
        <span className="text-sm font-semibold text-meter-text-dim">
          Verifying admin session...
        </span>
      </div>
    );
  }

  if (!isAuthenticated || user?.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }

  return <Layout>{children}</Layout>;
};

const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-meter-black flex flex-col items-center justify-center gap-2">
        <Loader2 size={32} className="animate-spin text-meter-green" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

const LandingRoute = ({ children }) => {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-meter-black flex flex-col items-center justify-center gap-2">
        <Loader2 size={32} className="animate-spin text-meter-green" />
      </div>
    );
  }

  return children;
};

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Landing Page — The Meter */}
          <Route
            path="/"
            element={
              <LandingRoute>
                <MeterLanding />
              </LandingRoute>
            }
          />

          {/* Public Routes */}
          <Route
            path="/login"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PublicRoute>
                <Register />
              </PublicRoute>
            }
          />

          {/* Protected Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/periods/new"
            element={
              <ProtectedRoute>
                <NewPeriod />
              </ProtectedRoute>
            }
          />
          <Route
            path="/periods/:id"
            element={
              <ProtectedRoute>
                <PeriodDetail />
              </ProtectedRoute>
            }
          />
          <Route
            path="/history"
            element={
              <ProtectedRoute>
                <History />
              </ProtectedRoute>
            }
          />
          <Route
            path="/contact"
            element={
              <Layout>
                <ContactUs />
              </Layout>
            }
          />

          {/* Admin Protected Routes */}
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/users/:id"
            element={
              <AdminRoute>
                <AdminUserDetail />
              </AdminRoute>
            }
          />

          {/* Catch-all redirect to landing */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}
