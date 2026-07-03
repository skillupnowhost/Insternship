import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Loader2, CheckCircle, ArrowLeft } from 'lucide-react';
import { supabase } from '../supabaseClient';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  // Auto-dismiss errors after 8 seconds
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(null), 8000);
      return () => clearTimeout(timer);
    }
  }, [error]);
git checkout digigold
  const handleReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + '/reset-password',
      });

      if (error) throw error;
      setSuccess(true);
    } catch (error) {
      const msg = error.message || String(error);
      setError(msg === '{}' ? 'Authentication server rate limit hit or connection issue. Please try again later.' : msg);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="auth-card animate-fade-in" style={{ textAlign: 'center' }}>
        <CheckCircle size={64} color="var(--primary-emerald)" style={{ margin: '0 auto 1.5rem' }} />
        <div className="auth-header">
          <h1>Email Sent!</h1>
          <p>If an account exists, a password reset link has been sent to your email.</p>
        </div>
        <Link to="/login" className="btn btn-outline" style={{ marginTop: '2rem' }}>
          Return to Login
        </Link>
      </div>
    );
  }

  return (
    <div className="auth-card animate-fade-in">
      <div className="auth-header">
        <h1>Reset Password</h1>
        <p>Enter your email to receive reset instructions.</p>
      </div>

      {error && (
        <div className="alert alert-error animate-fade-in">
          {error}
        </div>
      )}

      <form onSubmit={handleReset}>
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
          {loading ? <Loader2 className="animate-spin" /> : 'Send Reset Link'}
        </button>
      </form>

      <div className="auth-links">
        <Link to="/login" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
          <ArrowLeft size={16} /> Back to Login
        </Link>
      </div>
    </div>
  );
};

export default ForgotPassword;
