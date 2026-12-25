import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import PublicHeader from './components/PublicHeader';
import Footer from './components/Footer';
import AppShell from './components/AppShell';

// Public pages (eager)
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import VerifyPage from './pages/VerifyPage';
import DirectVerifyPage from './pages/DirectVerifyPage';

// Admin pages (lazy-loaded)
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const IssueCertificatePage = lazy(() => import('./pages/IssueCertificatePage'));
const CertificatesListPage = lazy(() => import('./pages/CertificatesListPage'));
const CertificateDetailPage = lazy(() => import('./pages/CertificateDetailPage'));
const BlockchainExplorerPage = lazy(() => import('./pages/BlockchainExplorerPage'));
const InstitutionManagementPage = lazy(() => import('./pages/InstitutionManagementPage'));
const ActivityLogsPage = lazy(() => import('./pages/ActivityLogsPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));

import { authService } from './services/api';

function PageLoader() {
  return (
    <div className="py-20 text-center text-sm text-slate-500">
      <div className="w-6 h-6 border-2 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
      Loading workspace...
    </div>
  );
}

function PublicLayout({ children }) {
  return (
    <div className="flex flex-col min-h-screen bg-[#F8FAFC] text-[#1E293B]">
      <PublicHeader />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

function ProtectedRoute({ children }) {
  if (!authService.isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }
  return (
    <AppShell>
      <Suspense fallback={<PageLoader />}>{children}</Suspense>
    </AppShell>
  );
}

export default function App() {
  return (
    <Router>
      <Routes>
        <Route
          path="/"
          element={
            <PublicLayout>
              <LandingPage />
            </PublicLayout>
          }
        />
        <Route
          path="/login"
          element={
            <PublicLayout>
              <LoginPage />
            </PublicLayout>
          }
        />
        <Route
          path="/verify"
          element={
            <PublicLayout>
              <VerifyPage />
            </PublicLayout>
          }
        />
        <Route
          path="/verify/:id"
          element={
            <PublicLayout>
              <DirectVerifyPage />
            </PublicLayout>
          }
        />

        {/* Authenticated Admin Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/issue"
          element={
            <ProtectedRoute>
              <IssueCertificatePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/certificates"
          element={
            <ProtectedRoute>
              <CertificatesListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/certificate/:id"
          element={
            <ProtectedRoute>
              <CertificateDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/explorer"
          element={
            <ProtectedRoute>
              <BlockchainExplorerPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/institution"
          element={
            <ProtectedRoute>
              <InstitutionManagementPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/activity"
          element={
            <ProtectedRoute>
              <ActivityLogsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <SettingsPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}
