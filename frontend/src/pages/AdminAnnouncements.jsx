import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { 
  Megaphone, 
  ShieldAlert, 
  Plus, 
  Edit3, 
  Trash2, 
  Check, 
  X,
  AlertTriangle,
  FolderOpen,
  Calendar
} from 'lucide-react';

const API_BASE = 'http://localhost:5000/api/notifications/admin';

const AdminAnnouncements = () => {
  const { session } = useAuth();
  const [activeTab, setActiveTab] = useState('alerts');
  const [loading, setLoading] = useState(true);

  // List States
  const [alerts, setAlerts] = useState([]);
  const [announcements, setAnnouncements] = useState([]);

  // Form States (Alerts)
  const [alertId, setAlertId] = useState(null);
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');
  const [alertCategory, setAlertCategory] = useState('maintenance');
  const [alertIsActive, setAlertIsActive] = useState(true);
  const [showAlertForm, setShowAlertForm] = useState(false);

  // Form States (Announcements)
  const [announcementId, setAnnouncementId] = useState(null);
  const [annTitle, setAnnTitle] = useState('');
  const [annDescription, setAnnDescription] = useState('');
  const [annStatus, setAnnStatus] = useState('active');
  const [showAnnForm, setShowAnnForm] = useState(false);

  const fetchAlerts = async () => {
    try {
      const token = session?.access_token;
      const res = await axios.get(`${API_BASE}/alerts`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAlerts(res.data);
    } catch (err) {
      console.error('Error fetching admin alerts:', err);
    }
  };

  const fetchAnnouncements = async () => {
    try {
      const token = session?.access_token;
      const res = await axios.get(`${API_BASE}/announcements`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAnnouncements(res.data);
    } catch (err) {
      console.error('Error fetching admin announcements:', err);
    }
  };

  const loadData = async () => {
    setLoading(true);
    await Promise.all([fetchAlerts(), fetchAnnouncements()]);
    setLoading(false);
  };

  useEffect(() => {
    if (session?.user) {
      loadData();
    }
  }, [session]);

  // Alert Actions
  const handleAlertSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = session?.access_token;
      const payload = {
        title: alertTitle,
        message: alertMessage,
        category: alertCategory,
        is_active: alertIsActive
      };

      if (alertId) {
        // Edit Mode
        await axios.put(`${API_BASE}/alerts/${alertId}`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        });
      } else {
        // Create Mode
        await axios.post(`${API_BASE}/alerts`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }

      // Reset
      resetAlertForm();
      fetchAlerts();
    } catch (err) {
      console.error('Error submitting alert:', err);
      const msg = err.response?.data?.error || err.message;
      alert(`Failed to save system alert: ${msg}`);
    }
  };

  const resetAlertForm = () => {
    setAlertId(null);
    setAlertTitle('');
    setAlertMessage('');
    setAlertCategory('maintenance');
    setAlertIsActive(true);
    setShowAlertForm(false);
  };

  const editAlert = (alertItem) => {
    setAlertId(alertItem.id);
    setAlertTitle(alertItem.title);
    setAlertMessage(alertItem.message);
    setAlertCategory(alertItem.category);
    setAlertIsActive(alertItem.is_active);
    setShowAlertForm(true);
  };

  const deleteAlert = async (id) => {
    if (!window.confirm('Are you sure you want to delete this system alert?')) return;
    try {
      const token = session?.access_token;
      await axios.delete(`${API_BASE}/alerts/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchAlerts();
    } catch (err) {
      console.error('Error deleting alert:', err);
    }
  };

  // Announcement Actions
  const handleAnnSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = session?.access_token;
      const payload = {
        title: annTitle,
        description: annDescription,
        status: annStatus
      };

      if (announcementId) {
        // Edit Mode
        await axios.put(`${API_BASE}/announcements/${announcementId}`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        });
      } else {
        // Create Mode
        await axios.post(`${API_BASE}/announcements`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }

      // Reset
      resetAnnForm();
      fetchAnnouncements();
    } catch (err) {
      console.error('Error submitting announcement:', err);
      const msg = err.response?.data?.error || err.message;
      alert(`Failed to save announcement: ${msg}`);
    }
  };

  const resetAnnForm = () => {
    setAnnouncementId(null);
    setAnnTitle('');
    setAnnDescription('');
    setAnnStatus('active');
    setShowAnnForm(false);
  };

  const editAnnouncement = (ann) => {
    setAnnouncementId(ann.id);
    setAnnTitle(ann.title);
    setAnnDescription(ann.description);
    setAnnStatus(ann.status);
    setShowAnnForm(true);
  };

  const deleteAnnouncement = async (id) => {
    if (!window.confirm('Are you sure you want to delete this announcement?')) return;
    try {
      const token = session?.access_token;
      await axios.delete(`${API_BASE}/announcements/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchAnnouncements();
    } catch (err) {
      console.error('Error deleting announcement:', err);
    }
  };

  return (
    <div className="dashboard-container container py-5" style={{ minHeight: '80vh' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: '700' }}>Communication Governance</h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Publish system alerts and announcements to all users.</p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className={`btn ${activeTab === 'alerts' ? 'btn-primary' : 'btn-outline'}`}
            style={{ height: '40px', padding: '0 1rem', fontSize: '0.85rem' }}
            onClick={() => setActiveTab('alerts')}
          >
            System Alerts
          </button>
          <button 
            className={`btn ${activeTab === 'announcements' ? 'btn-primary' : 'btn-outline'}`}
            style={{ height: '40px', padding: '0 1rem', fontSize: '0.85rem' }}
            onClick={() => setActiveTab('announcements')}
          >
            Announcements Board
          </button>
        </div>
      </div>

      {loading ? (
        <p style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Loading records...</p>
      ) : activeTab === 'alerts' ? (
        
        // ==========================================
        // TAB 1: SYSTEM ALERTS
        // ==========================================
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: '700' }}>Active System Alerts</h3>
            {!showAlertForm && (
              <button 
                onClick={() => setShowAlertForm(true)}
                className="btn btn-primary"
                style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', height: '40px', padding: '0 1.25rem', fontSize: '0.85rem', background: 'var(--primary-gold)' }}
              >
                <Plus size={16} /> Create Alert
              </button>
            )}
          </div>

          {showAlertForm && (
            <div className="card-box animate-fade-in" style={{ border: 'none', borderRadius: '20px', padding: '2rem', marginBottom: '2rem' }}>
              <h4 style={{ marginBottom: '1.5rem', fontWeight: '700' }}>
                {alertId ? 'Edit System Alert' : 'Create New System Alert'}
              </h4>
              <form onSubmit={handleAlertSubmit}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  
                  {/* Category Selection */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Category</label>
                    <select
                      value={alertCategory}
                      onChange={(e) => setAlertCategory(e.target.value)}
                      className="currency-select"
                      style={{ width: '100%', background: 'var(--bg-dark)', height: '44px' }}
                    >
                      <option value="maintenance">Maintenance Notification</option>
                      <option value="security">Security Alert</option>
                      <option value="account">Account Alert</option>
                      <option value="transaction">Transaction-Related Alert</option>
                    </select>
                  </div>

                  {/* Title */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Alert Title</label>
                    <input 
                      type="text"
                      required
                      placeholder="e.g. Scheduled Maintenance Alert"
                      value={alertTitle}
                      onChange={(e) => setAlertTitle(e.target.value)}
                      className="currency-select"
                      style={{ width: '100%', background: 'var(--bg-dark)', height: '44px' }}
                    />
                  </div>

                  {/* Message */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Alert Message Description</label>
                    <textarea 
                      required
                      rows={3}
                      placeholder="Enter detailed message explaining the alert details to the users..."
                      value={alertMessage}
                      onChange={(e) => setAlertMessage(e.target.value)}
                      className="currency-select"
                      style={{ width: '100%', background: 'var(--bg-dark)', height: 'auto', padding: '0.75rem' }}
                    />
                  </div>

                  {/* Active Toggle */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input 
                      type="checkbox"
                      id="alertIsActive"
                      checked={alertIsActive}
                      onChange={(e) => setAlertIsActive(e.target.checked)}
                      style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                    />
                    <label htmlFor="alertIsActive" style={{ fontSize: '0.9rem', fontWeight: '600', cursor: 'pointer' }}>
                      Publish Immediately (Make Alert Active)
                    </label>
                  </div>

                  {/* Action Buttons */}
                  <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
                    <button 
                      type="submit"
                      className="btn btn-primary"
                      style={{ height: '44px', padding: '0 1.5rem', background: 'var(--primary-gold)' }}
                    >
                      {alertId ? 'Update Alert' : 'Create Alert'}
                    </button>
                    <button 
                      type="button"
                      onClick={resetAlertForm}
                      className="btn btn-outline"
                      style={{ height: '44px', padding: '0 1.5rem' }}
                    >
                      Cancel
                    </button>
                  </div>

                </div>
              </form>
            </div>
          )}

          {/* List of Alerts */}
          <div className="card-box" style={{ border: 'none', borderRadius: '20px', padding: '2rem' }}>
            {alerts.length === 0 ? (
              <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>No system alerts created yet.</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--glass-border)', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '1rem 0.5rem' }}>Category</th>
                      <th style={{ padding: '1rem 0.5rem' }}>Title & Message</th>
                      <th style={{ padding: '1rem 0.5rem' }}>Status</th>
                      <th style={{ padding: '1rem 0.5rem', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {alerts.map(a => (
                      <tr key={a.id} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                        <td style={{ padding: '1rem 0.5rem' }}>
                          <span style={{ 
                            padding: '0.2rem 0.6rem', 
                            borderRadius: '4px', 
                            fontSize: '0.75rem',
                            fontWeight: '600',
                            textTransform: 'uppercase',
                            background: a.category === 'security' ? '#fee2e2' : '#fef9c3',
                            color: a.category === 'security' ? '#991b1b' : '#854d0e'
                          }}>
                            {a.category}
                          </span>
                        </td>
                        <td style={{ padding: '1rem 0.5rem', maxWidth: '400px' }}>
                          <strong style={{ color: 'var(--text-main)' }}>{a.title}</strong>
                          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.2rem', lineHeight: '1.4' }}>{a.message}</div>
                        </td>
                        <td style={{ padding: '1rem 0.5rem' }}>
                          <span style={{ 
                            padding: '0.2rem 0.6rem', 
                            borderRadius: '999px', 
                            fontSize: '0.75rem',
                            fontWeight: '600',
                            background: a.is_active ? '#dcfce7' : '#f3f4f6',
                            color: a.is_active ? '#166534' : '#6b7280'
                          }}>
                            {a.is_active ? 'ACTIVE' : 'INACTIVE'}
                          </span>
                        </td>
                        <td style={{ padding: '1rem 0.5rem', textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                            <button 
                              onClick={() => editAlert(a)}
                              className="btn btn-outline"
                              style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem', height: '32px' }}
                            >
                              <Edit3 size={14} />
                            </button>
                            <button 
                              onClick={() => deleteAlert(a.id)}
                              className="btn btn-outline"
                              style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem', height: '32px', borderColor: 'rgba(239,68,68,0.2)', color: '#ef4444' }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        
        // ==========================================
        // TAB 2: ANNOUNCEMENTS
        // ==========================================
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: '700' }}>Active Announcements</h3>
            {!showAnnForm && (
              <button 
                onClick={() => setShowAnnForm(true)}
                className="btn btn-primary"
                style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', height: '40px', padding: '0 1.25rem', fontSize: '0.85rem', background: 'var(--primary-gold)' }}
              >
                <Plus size={16} /> Create Announcement
              </button>
            )}
          </div>

          {showAnnForm && (
            <div className="card-box animate-fade-in" style={{ border: 'none', borderRadius: '20px', padding: '2rem', marginBottom: '2rem' }}>
              <h4 style={{ marginBottom: '1.5rem', fontWeight: '700' }}>
                {announcementId ? 'Edit Announcement' : 'Create New Announcement'}
              </h4>
              <form onSubmit={handleAnnSubmit}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  
                  {/* Title */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Announcement Title</label>
                    <input 
                      type="text"
                      required
                      placeholder="e.g. Gold Price Index Upgrades"
                      value={annTitle}
                      onChange={(e) => setAnnTitle(e.target.value)}
                      className="currency-select"
                      style={{ width: '100%', background: 'var(--bg-dark)', height: '44px' }}
                    />
                  </div>

                  {/* Description */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Description / Content</label>
                    <textarea 
                      required
                      rows={5}
                      placeholder="Write the complete announcement context that will be readable on the board..."
                      value={annDescription}
                      onChange={(e) => setAnnDescription(e.target.value)}
                      className="currency-select"
                      style={{ width: '100%', background: 'var(--bg-dark)', height: 'auto', padding: '0.75rem' }}
                    />
                  </div>

                  {/* Status Selection */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Status</label>
                    <select
                      value={annStatus}
                      onChange={(e) => setAnnStatus(e.target.value)}
                      className="currency-select"
                      style={{ width: '100%', background: 'var(--bg-dark)', height: '44px' }}
                    >
                      <option value="active">Active (Visible to users)</option>
                      <option value="inactive">Inactive (Hidden)</option>
                    </select>
                  </div>

                  {/* Action Buttons */}
                  <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
                    <button 
                      type="submit"
                      className="btn btn-primary"
                      style={{ height: '44px', padding: '0 1.5rem', background: 'var(--primary-gold)' }}
                    >
                      {announcementId ? 'Update Announcement' : 'Publish Announcement'}
                    </button>
                    <button 
                      type="button"
                      onClick={resetAnnForm}
                      className="btn btn-outline"
                      style={{ height: '44px', padding: '0 1.5rem' }}
                    >
                      Cancel
                    </button>
                  </div>

                </div>
              </form>
            </div>
          )}

          {/* List of Announcements */}
          <div className="card-box" style={{ border: 'none', borderRadius: '20px', padding: '2rem' }}>
            {announcements.length === 0 ? (
              <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>No announcements created yet.</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--glass-border)', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '1rem 0.5rem' }}>Published Date</th>
                      <th style={{ padding: '1rem 0.5rem' }}>Title & Content</th>
                      <th style={{ padding: '1rem 0.5rem' }}>Status</th>
                      <th style={{ padding: '1rem 0.5rem', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {announcements.map(ann => (
                      <tr key={ann.id} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                        <td style={{ padding: '1rem 0.5rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            <Calendar size={14} />
                            <span>{new Date(ann.created_at).toLocaleDateString()}</span>
                          </div>
                        </td>
                        <td style={{ padding: '1rem 0.5rem', maxWidth: '400px' }}>
                          <strong style={{ color: 'var(--text-main)' }}>{ann.title}</strong>
                          <div style={{ 
                            fontSize: '0.85rem', 
                            color: 'var(--text-muted)', 
                            marginTop: '0.2rem', 
                            lineHeight: '1.4',
                            maxHeight: '60px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}>
                            {ann.description}
                          </div>
                        </td>
                        <td style={{ padding: '1rem 0.5rem' }}>
                          <span style={{ 
                            padding: '0.2rem 0.6rem', 
                            borderRadius: '999px', 
                            fontSize: '0.75rem',
                            fontWeight: '600',
                            background: ann.status === 'active' ? '#dcfce7' : '#f3f4f6',
                            color: ann.status === 'active' ? '#166534' : '#6b7280'
                          }}>
                            {ann.status.toUpperCase()}
                          </span>
                        </td>
                        <td style={{ padding: '1rem 0.5rem', textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                            <button 
                              onClick={() => editAnnouncement(ann)}
                              className="btn btn-outline"
                              style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem', height: '32px' }}
                            >
                              <Edit3 size={14} />
                            </button>
                            <button 
                              onClick={() => deleteAnnouncement(ann.id)}
                              className="btn btn-outline"
                              style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem', height: '32px', borderColor: 'rgba(239,68,68,0.2)', color: '#ef4444' }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

      )}

    </div>
  );
};

export default AdminAnnouncements;
