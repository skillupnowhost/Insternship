import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, Shield, User, Loader2, QrCode, CheckCircle, FileText, Upload, AlertCircle, Phone } from 'lucide-react';
import { supabase } from '../supabaseClient';
import { QRCodeSVG } from 'qrcode.react';
import PhoneInput from 'react-phone-number-input';
import 'react-phone-number-input/style.css';
import { ALL_COUNTRIES } from '../data/countries';

const Dashboard = () => {
  const { user, profile, signOut } = useAuth();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('profile'); // profile, kyc, security
  
  // Security State
  const [mfaStatus, setMfaStatus] = useState('loading');
  const [qrCodeData, setQrCodeData] = useState(null);
  const [factorId, setFactorId] = useState('');
  const [verifyCode, setVerifyCode] = useState('');
  const [mfaError, setMfaError] = useState('');

  // Profile State
  const [formData, setFormData] = useState({
    full_name: '',
    phone_number: '',
    house_no: '',
    address_line_1: '',
    address_line_2: '',
    landmark: '',
    postal_code: '',
    country: 'US',
    ssn: ''
  });
  const [profileMessage, setProfileMessage] = useState('');

  // KYC State
  const [kycDocs, setKycDocs] = useState([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    checkMFAStatus();
    if (profile) {
      let parsedAddress = {
        house_no: '',
        address_line_1: '',
        address_line_2: '',
        landmark: '',
        postal_code: '',
        country: 'US'
      };

      if (profile.address) {
        try {
          const json = JSON.parse(profile.address);
          if (json && typeof json === 'object') {
            parsedAddress = {
              house_no: json.house_no || '',
              address_line_1: json.address_line_1 || '',
              address_line_2: json.address_line_2 || '',
              landmark: json.landmark || '',
              postal_code: json.postal_code || '',
              country: json.country || 'US'
            };
          }
        } catch (e) {
          // Fallback for legacy address string
          parsedAddress.address_line_1 = profile.address;
        }
      }

      setFormData({
        full_name: profile.full_name || '',
        phone_number: profile.phone_number || '',
        house_no: parsedAddress.house_no,
        address_line_1: parsedAddress.address_line_1,
        address_line_2: parsedAddress.address_line_2,
        landmark: parsedAddress.landmark,
        postal_code: parsedAddress.postal_code,
        country: parsedAddress.country,
        ssn: profile.ssn || ''
      });
      fetchKycDocs();
    }
  }, [profile]);

  const fetchKycDocs = async () => {
    const { data, error } = await supabase
      .from('kyc_documents')
      .select('*')
      .eq('user_id', user.id)
      .order('uploaded_at', { ascending: false });
    if (!error && data) setKycDocs(data);
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setProfileMessage('');
    try {
      const addressJson = JSON.stringify({
        house_no: formData.house_no,
        address_line_1: formData.address_line_1,
        address_line_2: formData.address_line_2,
        landmark: formData.landmark,
        postal_code: formData.postal_code,
        country: formData.country
      });

      const selectedCountryObj = ALL_COUNTRIES.find(c => c.code === formData.country);
      const countryNameVal = selectedCountryObj ? selectedCountryObj.name : 'United States';

      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: formData.full_name,
          phone_number: formData.phone_number,
          address: addressJson,
          ssn: formData.ssn,
          country: countryNameVal,
          country_code: formData.country
        })
        .eq('id', user.id);
      if (error) throw error;
      setProfileMessage('Profile updated successfully!');
    } catch (err) {
      setProfileMessage('Error updating profile: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e, documentType) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${documentType}-${Math.random()}.${fileExt}`;
      const filePath = `${user.id}/${fileName}`;

      // Upload to Storage
      const { error: uploadError } = await supabase.storage
        .from('kyc-documents')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      // Insert record into kyc_documents
      const { error: dbError } = await supabase
        .from('kyc_documents')
        .insert({
          user_id: user.id,
          document_type: documentType,
          file_url: filePath,
          status: 'pending'
        });

      if (dbError) throw dbError;
      
      // Update profile status if needed
      await supabase.from('profiles').update({ kyc_status: 'in_progress' }).eq('id', user.id);
      
      alert(`${documentType.replace('_', ' ')} uploaded successfully! Unlocking Module 3...`);
      window.location.href = '/home';
    } catch (err) {
      console.error(err);
      alert('Upload failed: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  const getDocData = (type) => {
    const doc = kycDocs.find(d => d.document_type === type);
    return doc || null;
  };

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
      setMfaStatus('disabled');
    }
  };

  const handleSetup2FA = async () => {
    setMfaStatus('setup');
    try {
      const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp' });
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
      const { data: factors } = await supabase.auth.mfa.listFactors();
      const totpFactor = factors?.totp?.[0];
      if (totpFactor) {
        await supabase.auth.mfa.unenroll({ factorId: totpFactor.id });
        setMfaStatus('disabled');
      }
    } catch (err) {
      console.error(err);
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
    <div className="dashboard-content animate-fade-in" style={{ maxWidth: '900px', width: '100%', margin: '0 auto', textAlign: 'left' }}>
      <div style={{ textAlign: 'center' }}>
        <Shield size={64} color="var(--primary-gold)" style={{ margin: '0 auto 1.5rem' }} />
        <h1 style={{ fontSize: '2.5rem', marginBottom: '1rem', background: 'linear-gradient(90deg, var(--primary-gold), var(--primary-emerald))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          Customer Dashboard
        </h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', fontSize: '1.1rem' }}>
          Welcome back, {profile?.full_name || user?.email}
        </p>
      </div>

      {/* Tabs */}
      <div className="dashboard-tabs">
        <button onClick={() => setActiveTab('profile')} className={`btn ${activeTab === 'profile' ? 'btn-primary' : 'btn-outline'}`} style={{ flex: 1 }}>
          <User size={18} /> Profile Info
        </button>
        <button onClick={() => setActiveTab('kyc')} className={`btn ${activeTab === 'kyc' ? 'btn-primary' : 'btn-outline'}`} style={{ flex: 1 }}>
          <FileText size={18} /> KYC Verification
        </button>
        <button onClick={() => setActiveTab('security')} className={`btn ${activeTab === 'security' ? 'btn-primary' : 'btn-outline'}`} style={{ flex: 1 }}>
          <Shield size={18} /> Security (2FA)
        </button>
      </div>

      <div className="card-box">
        
        {/* PROFILE TAB */}
        {activeTab === 'profile' && (
          <div className="animate-fade-in">
            <h3 style={{ marginBottom: '1.5rem', color: 'var(--primary-gold)' }}>Personal Information</h3>
            <form onSubmit={handleProfileUpdate}>
              <div className="responsive-grid">
                <div className="form-group">
                  <label>Full Name</label>
                  <input type="text" className="form-control" value={formData.full_name} onChange={e => setFormData({...formData, full_name: e.target.value})} required />
                </div>
                <div className="form-group">
                  <label>Phone Number</label>
                  <div className="form-input-wrapper">
                    <Phone size={18} />
                    <PhoneInput
                      defaultCountry="US"
                      className="form-control phone-input-container"
                      value={formData.phone_number}
                      onChange={(value) => setFormData({...formData, phone_number: value})}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label>House No</label>
                  <input type="text" className="form-control" value={formData.house_no} onChange={e => setFormData({...formData, house_no: e.target.value})} placeholder="e.g. Apt 4B, 123" />
                </div>
                <div className="form-group">
                  <label>Landmark</label>
                  <input type="text" className="form-control" value={formData.landmark} onChange={e => setFormData({...formData, landmark: e.target.value})} placeholder="e.g. Near Central Park" />
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label>Address Column 1</label>
                  <input type="text" className="form-control" value={formData.address_line_1} onChange={e => setFormData({...formData, address_line_1: e.target.value})} placeholder="Street address, P.O. Box" required />
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label>Address Column 2</label>
                  <input type="text" className="form-control" value={formData.address_line_2} onChange={e => setFormData({...formData, address_line_2: e.target.value})} placeholder="Apartment, suite, unit, building, floor" />
                </div>
                <div className="form-group">
                  <label>Postal Code</label>
                  <input type="text" className="form-control" value={formData.postal_code} onChange={e => setFormData({...formData, postal_code: e.target.value})} placeholder="e.g. 10001" required />
                </div>
                <div className="form-group">
                  <label>Country Selection</label>
                  <select className="form-control" value={formData.country} onChange={e => setFormData({...formData, country: e.target.value})} required>
                    {ALL_COUNTRIES.map(country => (
                      <option key={country.code} value={country.code}>{country.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Social Security Number (SSN)</label>
                  <input type="text" className="form-control" value={formData.ssn} onChange={e => setFormData({...formData, ssn: e.target.value})} placeholder="XXX-XX-XXXX" />
                </div>
              </div>
              {profileMessage && <p style={{ color: 'var(--primary-emerald)', marginTop: '1rem' }}>{profileMessage}</p>}
              <button type="submit" className="btn btn-primary" style={{ marginTop: '1.5rem' }} disabled={loading}>
                {loading ? <Loader2 className="animate-spin" /> : 'Save Profile'}
              </button>
            </form>
          </div>
        )}

        {/* KYC TAB */}
        {activeTab === 'kyc' && (
          <div className="animate-fade-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ color: 'var(--primary-gold)' }}>Identity Verification</h3>
              <span style={{ 
                padding: '0.5rem 1rem', 
                borderRadius: '999px', 
                fontWeight: '600',
                background: profile?.kyc_status === 'verified' ? '#dcfce7' : profile?.kyc_status === 'rejected' ? '#fee2e2' : '#fef9c3',
                color: profile?.kyc_status === 'verified' ? '#166534' : profile?.kyc_status === 'rejected' ? '#991b1b' : '#854d0e'
              }}>
                Status: {profile?.kyc_status?.toUpperCase() || 'PENDING'}
              </span>
            </div>
            
            <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>Please upload the required documents below to verify your identity. Files must be clear and readable.</p>
            
            {uploading && (
              <div style={{ padding: '1rem', background: '#e0f2fe', color: '#0369a1', borderRadius: '8px', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Loader2 className="animate-spin" size={20} /> Uploading document...
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {[
                { type: 'national_id', label: 'National ID Card (Front & Back)' },
                { type: 'passport', label: 'Passport (Photo Page)' },
                { type: 'address_proof', label: 'Proof of Address (Utility Bill/Bank Statement)' },
                { type: 'selfie', label: 'Selfie with ID' }
              ].map(doc => {
                const docData = getDocData(doc.type);
                const status = docData ? docData.status : 'Not Uploaded';
                const reason = docData?.rejection_reason;
                return (
                  <div key={doc.type} className="kyc-doc-row">
                    <div>
                      <h4 style={{ margin: 0 }}>{doc.label}</h4>
                      <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>Status: <strong style={{ color: status === 'approved' ? '#166534' : status === 'rejected' ? '#ef4444' : '#854d0e' }}>{status.toUpperCase()}</strong></p>
                      {status === 'rejected' && reason && (
                        <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.85rem', color: '#ef4444', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <AlertCircle size={14} /> Reason: {reason}
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="btn btn-outline" style={{ cursor: 'pointer', padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Upload size={16} /> Upload
                        <input type="file" accept="image/*,.pdf" style={{ display: 'none' }} onChange={(e) => handleFileUpload(e, doc.type)} disabled={uploading} />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* SECURITY TAB */}
        {activeTab === 'security' && (
          <div className="animate-fade-in" style={{ textAlign: 'center' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginBottom: '1rem', color: 'var(--text-main)' }}>
              <QrCode size={24} color="var(--primary-emerald)" /> Two-Factor Authentication (2FA)
            </h3>
            
            {mfaStatus === 'loading' && <Loader2 className="animate-spin" style={{ margin: '0 auto', color: 'var(--text-main)' }} />}
            
            {mfaStatus === 'disabled' && (
              <div className="animate-fade-in">
                <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Enhance your account security by enabling TOTP (Authenticator App).</p>
                <button onClick={handleSetup2FA} className="btn btn-primary" style={{ maxWidth: '200px', margin: '0 auto' }}>Enable 2FA Now</button>
              </div>
            )}

            {mfaStatus === 'enabled' && (
              <div className="animate-fade-in">
                <CheckCircle size={48} color="var(--primary-emerald)" style={{ margin: '0 auto 1rem' }} />
                <p style={{ color: 'var(--primary-emerald)', fontWeight: '700', fontSize: '1.25rem' }}>2FA is Enabled & Active</p>
                <button onClick={handleDisable2FA} className="btn btn-outline" style={{ maxWidth: '200px', margin: '0 auto', marginTop: '1.5rem', color: '#ef4444', borderColor: '#ef4444' }} disabled={loading}>Disable 2FA</button>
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
                    <input type="text" maxLength={6} className="form-control" style={{ textAlign: 'center', padding: '1rem', fontSize: '1.5rem', letterSpacing: '0.5rem', fontWeight: '700' }} value={verifyCode} onChange={(e) => setVerifyCode(e.target.value)} required />
                  </div>
                  {mfaError && <p style={{ color: '#ef4444', marginBottom: '1rem', fontSize: '0.9rem', fontWeight: '600' }}>{mfaError}</p>}
                  <button type="submit" className="btn btn-primary">Verify & Enable</button>
                </form>
              </div>
            )}
          </div>
        )}

      </div>

      <div style={{ textAlign: 'center' }}>
        <button onClick={handleLogout} className="btn btn-outline" style={{ maxWidth: '200px', margin: '0 auto' }} disabled={loading}>
          {loading ? <Loader2 className="animate-spin" /> : <><LogOut size={18} /> Secure Logout</>}
        </button>
      </div>
    </div>
  );
};

export default Dashboard;
