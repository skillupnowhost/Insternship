import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';

const VerifyOTP = () => {
  const [status, setStatus] = useState('verifying'); // verifying, success, error
  const [errorMsg, setErrorMsg] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Attempt to verify hash from URL (magic link/email verification flow from Supabase)
    const verifyToken = async () => {
      const hashParams = new URLSearchParams(location.hash.substring(1));
      const access_token = hashParams.get('access_token');
      const type = hashParams.get('type');
      const error = hashParams.get('error_description');

      if (error) {
        setStatus('error');
        setErrorMsg(error);
        return;
      }

      if (access_token && type === 'recovery') {
        setStatus('success');
        setTimeout(() => navigate('/reset-password'), 2000);
      } else if (access_token && type === 'signup') {
        setStatus('success');
        setTimeout(() => navigate('/dashboard'), 2000);
      } else {
        // Automatically handled by supabase.auth.onAuthStateChange in AuthContext usually
        // But we check just in case.
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          setStatus('success');
          setTimeout(() => navigate('/dashboard'), 2000);
        } else {
          setStatus('error');
          setErrorMsg('Invalid or expired verification link.');
        }
      }
    };

    verifyToken();
  }, [location, navigate]);

  return (
    <div className="auth-card animate-fade-in" style={{ textAlign: 'center' }}>
      {status === 'verifying' && (
        <>
          <Loader2 size={64} className="animate-spin" color="var(--primary-gold)" style={{ margin: '0 auto 1.5rem' }} />
          <h2>Verifying your request...</h2>
          <p>Please wait a moment.</p>
        </>
      )}

      {status === 'success' && (
        <>
          <CheckCircle size={64} color="var(--primary-emerald)" style={{ margin: '0 auto 1.5rem' }} />
          <h2>Verification Successful!</h2>
          <p>Redirecting you securely...</p>
        </>
      )}

      {status === 'error' && (
        <>
          <XCircle size={64} color="#ef4444" style={{ margin: '0 auto 1.5rem' }} />
          <h2>Verification Failed</h2>
          <p>{errorMsg}</p>
          <button onClick={() => navigate('/login')} className="btn btn-outline" style={{ marginTop: '2rem' }}>
            Return to Login
          </button>
        </>
      )}
    </div>
  );
};

export default VerifyOTP;
