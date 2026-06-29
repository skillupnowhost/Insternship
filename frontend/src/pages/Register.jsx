import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, UserPlus, Loader2, CheckCircle } from 'lucide-react';
import { supabase } from '../supabaseClient';

const Register = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
      });

      if (error) throw error;
      setSuccess(true);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const [otp, setOtp] = useState('');
  const [verifying, setVerifying] = useState(false);
  const navigate = useNavigate();

  if (success) {
    const handleVerifySignup = async (e) => {
      e.preventDefault();
      setVerifying(true);
      setError(null);
      try {
        const { error } = await supabase.auth.verifyOtp({
          email,
          token: otp,
          type: 'email' // or signup depending on supabase config
        });
        if (error) throw error;
        // Verification successful, redirect to dashboard
        navigate('/dashboard');
      } catch (error) {
        setError(error.message);
      } finally {
        setVerifying(false);
      }
    };

    return (
      <div className="auth-card animate-fade-in" style={{ textAlign: 'center' }}>
        <CheckCircle size={64} color="var(--primary-emerald)" style={{ margin: '0 auto 1.5rem' }} />
        <div className="auth-header">
          <h1>Verify Your Email</h1>
          <p>We sent a verification code to <strong>{email}</strong>.</p>
        </div>
        
        {error && (
          <div className="alert alert-error animate-fade-in" style={{ textAlign: 'left' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleVerifySignup} style={{ textAlign: 'left' }}>
          <div className="form-group">
            <label>Enter 6-Digit Code</label>
            <input 
              type="text" 
              className="form-control" 
              placeholder="000000"
              style={{ textAlign: 'center', fontSize: '1.25rem', letterSpacing: '0.25rem' }}
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={verifying}>
            {verifying ? <Loader2 className="animate-spin" /> : 'Verify Account'}
          </button>
        </form>

        <Link to="/login" className="btn btn-outline" style={{ marginTop: '1.5rem' }}>
          Return to Login
        </Link>
      </div>
    );
  }

  return (
    <div className="auth-card animate-fade-in">
      <div className="auth-header">
        <h1>Create Account</h1>
        <p>Join Au Emerald's secure platform</p>
      </div>

      {error && (
        <div className="alert alert-error animate-fade-in">
          {error}
        </div>
      )}

      <form onSubmit={handleRegister}>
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

        <div className="form-group">
          <label>Password</label>
          <div className="form-input-wrapper">
            <Lock />
            <input 
              type="password" 
              className="form-control" 
              placeholder="Create a strong password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>
        </div>

        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? <Loader2 className="animate-spin" /> : (
            <>
              Register <UserPlus size={20} />
            </>
          )}
        </button>
      </form>

      <div className="auth-links">
        <p style={{ marginTop: '1rem' }}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
