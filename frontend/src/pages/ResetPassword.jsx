import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Loader2, CheckCircle } from 'lucide-react';
import { supabase } from '../supabaseClient';

const ResetPassword = () => {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Supabase automatically parses the access_token from the URL hash
    // when the user clicks the reset link, and establishes a session.
    // If no session exists, they shouldn't be here.
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        setError("Invalid or expired password reset link.");
      }
    });
  }, []);

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const { error } = await supabase.auth.updateUser({
        password: password
      });

      if (error) throw error;
      setSuccess(true);
      
      // Automatically log them out and force them to login with new password
      await supabase.auth.signOut();
      
      setTimeout(() => {
        navigate('/login');
      }, 3000);
      
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="auth-card animate-fade-in" style={{ textAlign: 'center' }}>
        <CheckCircle size={64} color="var(--primary-emerald)" style={{ margin: '0 auto 1.5rem' }} />
        <div className="auth-header">
          <h1>Password Updated!</h1>
          <p>Your password has been securely changed.</p>
          <p style={{ marginTop: '1rem', color: 'var(--primary-emerald)' }}>Redirecting you to login...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-card animate-fade-in">
      <div className="auth-header">
        <h1>Create New Password</h1>
        <p>Please enter your new strong password below.</p>
      </div>

      {error && (
        <div className="alert alert-error animate-fade-in">
          {error}
        </div>
      )}

      <form onSubmit={handleUpdatePassword}>
        <div className="form-group">
          <label>New Password</label>
          <div className="form-input-wrapper">
            <Lock />
            <input 
              type="password" 
              className="form-control" 
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>
        </div>

        <button type="submit" className="btn btn-primary" disabled={loading || error}>
          {loading ? <Loader2 className="animate-spin" /> : 'Update Password'}
        </button>
      </form>
    </div>
  );
};

export default ResetPassword;
