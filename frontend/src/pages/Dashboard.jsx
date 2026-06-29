import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, Shield, User, Loader2, QrCode, CheckCircle } from 'lucide-react';
import { supabase } from '../supabaseClient';
import { QRCodeSVG } from 'qrcode.react';

const Dashboard = () => {
  const { user, signOut } = useAuth();
  const [loading, setLoading] = useState(false);
  const [mfaStatus, setMfaStatus] = useState('loading'); // loading, disabled, setup, enabled
  const [qrCodeData, setQrCodeData] = useState(null);
  const [factorId, setFactorId] = useState('');
  const [verifyCode, setVerifyCode] = useState('');
  const [mfaError, setMfaError] = useState('');

  useEffect(() => {
    checkMFAStatus();
  }, []);

  const checkMFAStatus = async () => {
    try {
      const { data: factors, error } = await supabase.auth.mfa.listFactors();
      if (error) throw error;
      
      const totpFactor = factors?.totp?.[0];
      if (totpFactor && totpFactor.status === 'verified') {
        setMfaStatus('enabled');
      } else {
        setMfaStatus('disabled');
      }
    } catch (err) {
      console.error(err);
      setMfaStatus('disabled');
    }
  };

  const handleSetup2FA = async () => {
    setMfaStatus('setup');
    try {
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
      });
      if (error) throw error;
      
      setQrCodeData(data.totp.uri);
      setFactorId(data.id);
    } catch (err) {
      setMfaError(err.message);
      setMfaStatus('disabled');
    }
  };

  const handleVerify2FA = async (e) => {
    e.preventDefault();
    setMfaError('');
    try {
      const challenge = await supabase.auth.mfa.challenge({ factorId });
      if (challenge.error) throw challenge.error;

      const verify = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challenge.data.id,
        code: verifyCode,
      });

      if (verify.error) throw verify.error;
      
      setMfaStatus('enabled');
    } catch (err) {
      setMfaError('Invalid code. Please try again.');
    }
  };

  const handleDisable2FA = async () => {
    setLoading(true);
    try {
      const { data: factors, error: factorsError } = await supabase.auth.mfa.listFactors();
      if (factorsError) throw factorsError;
      
      const totpFactor = factors?.totp?.[0];
      if (totpFactor) {
        const { error } = await supabase.auth.mfa.unenroll({ factorId: totpFactor.id });
        if (error) throw error;
        setMfaStatus('disabled');
        setQrCodeData(null);
        setFactorId('');
        setVerifyCode('');
      }
    } catch (err) {
      console.error(err);
      setMfaError('Failed to disable 2FA.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setLoading(true);
    await signOut();
    setLoading(false);
  };

  return (
    <div className="dashboard-content animate-fade-in" style={{ maxWidth: '800px', width: '100%', margin: '0 auto', textAlign: 'left' }}>
      <div style={{ textAlign: 'center' }}>
        <Shield size={64} color="var(--primary-gold)" style={{ margin: '0 auto 1.5rem' }} />
        <h1 style={{ fontSize: '2.5rem', marginBottom: '1rem', background: 'linear-gradient(90deg, var(--primary-gold), var(--primary-emerald))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          Dashboard Overview
        </h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', fontSize: '1.1rem' }}>
          Your secure session is active.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.5rem', marginBottom: '2rem' }}>
        {/* User Profile */}
        <div style={{ background: 'rgba(255, 255, 255, 0.8)', padding: '1.5rem', borderRadius: '16px', border: '1px solid rgba(0,0,0,0.05)', boxShadow: '0 4px 15px rgba(0,0,0,0.05)' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', color: 'var(--primary-gold)' }}>
            <User size={20} /> User Profile
          </h3>
          <p style={{ marginBottom: '0.5rem' }}><strong>Email:</strong> {user?.email}</p>
          <p style={{ marginBottom: '0.5rem' }}><strong>Status:</strong> <span style={{ color: 'var(--primary-emerald)' }}>Verified</span></p>
          <p><strong>Last Sign In:</strong> {new Date(user?.last_sign_in_at).toLocaleString()}</p>
        </div>
      </div>

      {/* 2FA Setup Section */}
      <div style={{ background: 'rgba(255, 255, 255, 0.8)', padding: '2rem', borderRadius: '16px', border: '1px solid rgba(0,0,0,0.05)', marginBottom: '2rem', textAlign: 'center', boxShadow: '0 4px 15px rgba(0,0,0,0.05)' }}>
        <h3 style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginBottom: '1rem', color: 'var(--text-main)' }}>
          <QrCode size={24} color="var(--primary-emerald)" /> Two-Factor Authentication (2FA)
        </h3>
        
        {mfaStatus === 'loading' && <Loader2 className="animate-spin" style={{ margin: '0 auto', color: 'var(--text-main)' }} />}
        
        {mfaStatus === 'disabled' && (
          <div className="animate-fade-in">
            <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
              Enhance your account security by enabling TOTP (Authenticator App).
            </p>
            <button onClick={handleSetup2FA} className="btn btn-primary" style={{ maxWidth: '200px', margin: '0 auto' }}>
              Enable 2FA Now
            </button>
          </div>
        )}

        {mfaStatus === 'enabled' && (
          <div className="animate-fade-in">
            <CheckCircle size={48} color="var(--primary-emerald)" style={{ margin: '0 auto 1rem' }} />
            <p style={{ color: 'var(--primary-emerald)', fontWeight: '700', fontSize: '1.25rem' }}>2FA is Enabled & Active</p>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', marginTop: '0.5rem', marginBottom: '1.5rem' }}>Your account is protected by an authenticator app.</p>
            <button onClick={handleDisable2FA} className="btn btn-outline" style={{ maxWidth: '200px', margin: '0 auto', color: '#ef4444', borderColor: '#ef4444' }} disabled={loading}>
              Disable 2FA
            </button>
          </div>
        )}

        {mfaStatus === 'setup' && qrCodeData && (
          <div className="animate-fade-in">
            <p style={{ marginBottom: '1rem', color: 'var(--text-muted)' }}>1. Scan this QR code with Google Authenticator or Authy:</p>
            <div style={{ background: 'white', padding: '1rem', display: 'inline-block', borderRadius: '16px', marginBottom: '1.5rem', border: '1px solid rgba(0,0,0,0.1)' }}>
              <QRCodeSVG value={qrCodeData} size={200} />
            </div>
            
            <form onSubmit={handleVerify2FA} style={{ maxWidth: '300px', margin: '0 auto' }}>
              <p style={{ marginBottom: '0.5rem', color: 'var(--text-muted)' }}>2. Enter the 6-digit code to verify:</p>
              <div className="form-group">
                <input 
                  type="text" 
                  maxLength={6} 
                  className="form-control" 
                  style={{ textAlign: 'center', padding: '1rem', fontSize: '1.5rem', letterSpacing: '0.5rem', fontWeight: '700' }}
                  placeholder="000000"
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value)}
                  required
                />
              </div>
              {mfaError && <p style={{ color: '#ef4444', marginBottom: '1rem', fontSize: '0.9rem', fontWeight: '600' }}>{mfaError}</p>}
              <button type="submit" className="btn btn-primary">Verify & Enable</button>
            </form>
          </div>
        )}
      </div>

      <div style={{ textAlign: 'center' }}>
        <button onClick={handleLogout} className="btn btn-outline" style={{ maxWidth: '200px', margin: '0 auto' }} disabled={loading}>
          {loading ? <Loader2 className="animate-spin" /> : (
            <>
              <LogOut size={18} /> Secure Logout
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default Dashboard;
