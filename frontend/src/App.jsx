import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Ticker from './components/Ticker';
import Footer from './components/Footer';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import Home from './pages/Home';
import Landing from './pages/Landing';
import Ledger from './pages/Ledger';
import VerifyOTP from './pages/VerifyOTP';
import TwoFactor from './pages/TwoFactor';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import NotificationCenter from './pages/NotificationCenter';
import Announcements from './pages/Announcements';
import BuyGoldSilver from './pages/BuyGoldSilver';
import { useAuth } from './context/AuthContext';

const ProtectedRoute = ({ children }) => {
  const { session } = useAuth();
  if (!session) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

const KycProtectedRoute = ({ children }) => {
  const { session, profile } = useAuth();
  
  if (!session) {
    return <Navigate to="/login" replace />;
  }
  
  // If not admin and KYC is pending, force them to Dashboard (Module 2)
  if (!profile?.is_admin && profile?.kyc_status === 'pending') {
    return <Navigate to="/dashboard" replace />;
  }
  
  return children;
};

// Only allows authenticated admin users. Redirects others to /home or /login.
const AdminProtectedRoute = ({ children }) => {
  const { session, profile, isAdmin } = useAuth();

  if (!session) {
    // Not logged in at all — go to login
    return <Navigate to="/login" replace />;
  }

  if (profile && !isAdmin) {
    // Logged in but NOT an admin — redirect to their home page with an unauthorized notice
    return <Navigate to="/home" replace />;
  }

  // profile might still be loading (null) — wait until it resolves
  if (!profile) return null;

  return children;
};

const AppContent = () => {
  const location = useLocation();
  const showTicker = location.pathname === '/market';

  return (
    <div className="app-container">
      <Header />
      {showTicker && <Ticker />}
      <main>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/verify-otp" element={<VerifyOTP />} />
          <Route path="/2fa" element={<TwoFactor />} />
          <Route path="/admin-login" element={<AdminLogin />} />
          <Route
            path="/admin"
            element={
              <AdminProtectedRoute>
                <AdminDashboard />
              </AdminProtectedRoute>
            }
          />
          <Route 
            path="/notifications" 
            element={
              <KycProtectedRoute>
                <NotificationCenter />
              </KycProtectedRoute>
            } 
          />

          <Route 
            path="/announcements" 
            element={
              <KycProtectedRoute>
                <Announcements />
              </KycProtectedRoute>
            } 
          />
          <Route 
            path="/home" 
            element={
              <KycProtectedRoute>
                <Home />
              </KycProtectedRoute>
            } 
          />
          <Route 
            path="/market" 
            element={
              <KycProtectedRoute>
                <Landing />
              </KycProtectedRoute>
            } 
          />
          <Route 
            path="/buy-metal" 
            element={
              <KycProtectedRoute>
                <BuyGoldSilver />
              </KycProtectedRoute>
            } 
          />
          <Route 
            path="/ledger" 
            element={
              <KycProtectedRoute>
                <Ledger />
              </KycProtectedRoute>
            } 
          />
          <Route
            path="/audit-log"
            element={
              <KycProtectedRoute>
                <Ledger auditOnly />
              </KycProtectedRoute>
            }
          />
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } 
          />
        </Routes>
      </main>
      <Footer />
    </div>
  );
};

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
