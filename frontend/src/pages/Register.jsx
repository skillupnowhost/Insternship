import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, UserPlus, Loader2, CheckCircle, User } from 'lucide-react';
import { supabase } from '../supabaseClient';

const Register = () => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const calculateStrength = (pwd) => {
    if (!pwd) return 0;
    let score = 0;
    if (pwd.length > 5) score += 25;
    if (pwd.length > 8) score += 25;
    if (/[A-Z]/.test(pwd)) score += 25;
    if (/[0-9]/.test(pwd) || /[^A-Za-z0-9]/.test(pwd)) score += 25;
    return score;
  };

  const strengthScore = calculateStrength(password);
  const getStrengthColor = () => {
    if (strengthScore <= 25) return '#ef4444'; // Red
    if (strengthScore <= 75) return '#eab308'; // Yellow
    return '#10b981'; // Emerald Green
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
          }
        }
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
          <label>Full Name</label>
          <div className="form-input-wrapper">
            <User />
            <input 
              type="text" 
              className="form-control" 
              placeholder="John Doe"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>
        </div>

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
          {password.length > 0 && (
            <div style={{ marginTop: '0.75rem' }} className="animate-fade-in">
              <div style={{ height: '6px', background: 'rgba(0,0,0,0.1)', borderRadius: '3px', overflow: 'hidden' }}>
                <div style={{ 
                  height: '100%', 
                  width: `${strengthScore}%`, 
                  background: getStrengthColor(),
                  transition: 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)'
                }} />
              </div>
              <p style={{ fontSize: '0.8rem', color: getStrengthColor(), marginTop: '0.35rem', textAlign: 'right', fontWeight: '600', transition: 'color 0.3s ease' }}>
                {strengthScore === 100 ? 'Strong' : strengthScore >= 50 ? 'Medium' : 'Weak'}
              </p>
            </div>
          )}
        </div>

        <div className="form-group" style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', marginTop: '1.5rem', transform: 'none' }}>
          <input 
            type="checkbox" 
            id="terms" 
            checked={termsAccepted}
            onChange={(e) => setTermsAccepted(e.target.checked)}
            required
            style={{ marginTop: '0.25rem', width: '18px', height: '18px', accentColor: 'var(--primary-emerald)' }}
          />
          <label htmlFor="terms" style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: '1.4', fontWeight: 'normal' }}>
            I agree to the <a href="#" style={{ color: 'var(--primary-emerald)', textDecoration: 'none' }}>Terms of Service</a> and <a href="#" style={{ color: 'var(--primary-emerald)', textDecoration: 'none' }}>Privacy Policy</a>, and I consent to the collection of my KYC information.
          </label>
        </div>

        <button type="submit" className="btn btn-primary" disabled={loading || !termsAccepted}>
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
