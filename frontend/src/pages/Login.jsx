import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, ArrowRight, Loader2, KeyRound } from 'lucide-react';
import { supabase } from '../supabaseClient';

const Login = () => {
  const [mode, setMode] = useState('otp'); // 'password' or 'otp'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    const cleanEmail = email?.trim();
    
    if (!cleanEmail) {
      setError("Please enter your email address first.");
      return;
    }
    
    // Basic email validation regex
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter a valid email address format.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: window.location.origin + '/reset-password',
      });
      if (error) throw error;
      setOtpSent(false); // Reset UI state just in case
      setError("Password reset link sent! Check your email.");
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) throw error;
      
      const { data: factors } = await supabase.auth.mfa.listFactors();
      const totpFactor = factors?.totp?.[0];
      
      if (totpFactor && totpFactor.status === 'verified') {
        navigate('/2fa', { state: { factorId: totpFactor.id } });
      } else {
        navigate('/dashboard');
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSendOTP = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
      });
      if (error) throw error;
      setOtpSent(true);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: otp,
        type: 'email'
      });
      if (error) throw error;
      const { data: factors } = await supabase.auth.mfa.listFactors();
      const totpFactor = factors?.totp?.[0];
      
      if (totpFactor && totpFactor.status === 'verified') {
        navigate('/2fa', { state: { factorId: totpFactor.id } });
      } else {
        navigate('/dashboard');
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-card animate-fade-in">
      <div className="auth-header">
        <h1>Welcome Back</h1>
        <p>Sign in securely to your Au Emerald account</p>
      </div>

      {error && (
        <div className="alert alert-error animate-fade-in">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
        <button 
          onClick={() => { setMode('password'); setError(null); }}
          className={`btn ${mode === 'password' ? 'btn-primary' : 'btn-outline'}`}
          style={{ padding: '0.75rem', fontSize: '0.9rem' }}
        >
          Password
        </button>
        <button 
          onClick={() => { setMode('otp'); setError(null); }}
          className={`btn ${mode === 'otp' ? 'btn-primary' : 'btn-outline'}`}
          style={{ padding: '0.75rem', fontSize: '0.9rem' }}
        >
          Email OTP
        </button>
      </div>

      {/* PASSWORD LOGIN */}
      {mode === 'password' && (
        <form onSubmit={handlePasswordLogin} className="animate-fade-in">
          <div className="form-group animate-slide-up delay-100">
            <label>Email Address</label>
            <div className="form-input-wrapper">
              <Mail />
              <input 
                type="email" 
                className="form-control" 
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group animate-slide-up delay-200">
            <label>Password</label>
            <div className="form-input-wrapper">
              <Lock />
              <input 
                type="password" 
                className="form-control" 
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary animate-slide-up delay-300" disabled={loading}>
            {loading ? <Loader2 className="animate-spin" /> : (
              <>
                Sign In <ArrowRight size={20} />
              </>
            )}
          </button>
        </form>
      )}

      {/* OTP LOGIN */}
      {mode === 'otp' && !otpSent && (
        <form onSubmit={handleSendOTP} className="animate-fade-in">
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
            We'll send a secure One-Time Password to your email.
          </p>
          <div className="form-group">
            <label>Email Address</label>
            <div className="form-input-wrapper">
              <Mail />
              <input 
                type="email" 
                className="form-control" 
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? <Loader2 className="animate-spin" /> : 'Send OTP'}
          </button>
        </form>
      )}

      {mode === 'otp' && otpSent && (
        <form onSubmit={handleVerifyOTP} className="animate-fade-in">
          <p style={{ color: '#10b981', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
            OTP sent! Check your inbox.
          </p>
          <div className="form-group">
            <label>Enter OTP Code</label>
            <div className="form-input-wrapper">
              <KeyRound />
              <input 
                type="text" 
                className="form-control" 
                placeholder="6-digit code"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                required
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? <Loader2 className="animate-spin" /> : 'Verify & Login'}
          </button>
        </form>
      )}

      <div className="auth-links">
        <p>
          <button 
            type="button" 
            onClick={handleForgotPassword}             style={{ background: 'none', border: 'none', color: 'var(--primary-emerald)', textDecoration: 'none', cursor: 'pointer', fontSize: '0.9rem' }}
            disabled={loading}
          >
            Forgot Password?
          </button>
        </p>
        <p style={{ marginTop: '1rem' }}>
          Don't have an account? <Link to="/register">Register here</Link>
        </p>
        <div style={{ marginTop: '2rem', paddingTop: '1rem', borderTop: '1px solid #f3f4f6' }}>
          <Link to="/admin-login" style={{ color: '#6b7280', fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem' }}>
            Admin Portal Access
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
