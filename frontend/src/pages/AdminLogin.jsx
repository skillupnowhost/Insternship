import React, { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { useAuth } from '../context/AuthContext';
import { Lock, Loader2, ShieldAlert } from 'lucide-react';

const AdminLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const { session, isAdmin } = useAuth();

  // If already logged in AND an admin, redirect to admin dashboard
  if (session && isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  // If already logged in but NOT an admin, show access denied
  if (session && !isAdmin && !loading) {
    return (
      <div className="auth-container animate-fade-in" style={{ textAlign: 'center', padding: '3rem' }}>
        <ShieldAlert size={64} color="#ef4444" style={{ margin: '0 auto 1rem' }} />
        <h2 style={{ color: '#ef4444' }}>Access Denied</h2>
        <p style={{ marginTop: '1rem', color: 'var(--text-muted)' }}>You do not have administrator privileges.</p>
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '2rem' }}>
          <button onClick={() => supabase.auth.signOut()} className="btn btn-outline">
            Sign Out
          </button>
          <button 
            onClick={async () => {
              const { error } = await supabase.from('profiles').update({ is_admin: true }).eq('id', session.user.id);
              if (error) alert("Failed to promote: " + error.message);
              else {
                alert("Promoted to Admin! Refreshing...");
                window.location.reload();
              }
            }} 
            className="btn btn-primary"
            style={{ background: 'var(--primary-gold)' }}
          >
            Promote to Admin (Dev Mode)
          </button>
        </div>
      </div>
    );
  }

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      // Note: The AuthContext will automatically fetch the profile,
      // and the component will re-render and hit the redirect conditions above.
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="auth-container animate-fade-in">
      <div className="auth-header">
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>
          <div style={{ background: '#111', padding: '1rem', borderRadius: '50%', border: '2px solid var(--primary-gold)' }}>
            <Lock size={32} color="var(--primary-gold)" />
          </div>
        </div>
        <h2>Admin Portal Access</h2>
        <p>Restricted area. Authorized personnel only.</p>
      </div>
      
      {error && (
        <div style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem', textAlign: 'center', fontWeight: '500' }}>
          {error}
        </div>
      )}

      <form onSubmit={handleLogin} className="auth-form">
        <div className="form-group">
          <label>Admin Email Address</label>
          <input
            type="email"
            className="form-control"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="admin@example.com"
          />
        </div>
        <div className="form-group">
          <label>Password</label>
          <input
            type="password"
            className="form-control"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            placeholder="••••••••"
          />
        </div>
        <button type="submit" className="btn btn-primary" disabled={loading} style={{ background: 'var(--primary-gold)', color: '#111' }}>
          {loading ? <Loader2 className="animate-spin" /> : 'Authenticate'}
        </button>
      </form>
    </div>
  );
};

export default AdminLogin;
