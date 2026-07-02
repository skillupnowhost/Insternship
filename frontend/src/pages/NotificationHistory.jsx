import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { 
  History, 
  Search, 
  Trash2, 
  Mail, 
  MessageSquare, 
  Bell, 
  Filter, 
  Calendar,
  CheckCircle,
  XCircle,
  Clock
} from 'lucide-react';

const API_BASE = 'http://localhost:5000/api/notifications';

const NotificationHistory = ({ isEmbed = false }) => {
  const { session } = useAuth();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filter States
  const [search, setSearch] = useState('');
  const [channelFilter, setChannelFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const token = session?.access_token;
      
      // Setup params
      const params = {};
      if (channelFilter !== 'all') params.channel = channelFilter;
      if (statusFilter !== 'all') params.status = statusFilter;
      if (dateFilter) params.date = dateFilter;

      const res = await axios.get(`${API_BASE}/history`, {
        headers: { Authorization: `Bearer ${token}` },
        params
      });
      setHistory(res.data);
    } catch (err) {
      console.error('Error fetching notification history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session?.user) {
      fetchHistory();
    }
  }, [session, channelFilter, statusFilter, dateFilter]);

  const clearHistoryLog = async () => {
    if (!window.confirm('Are you sure you want to permanently delete your entire notification history log? This cannot be undone.')) return;
    try {
      const token = session?.access_token;
      await axios.delete(`${API_BASE}/history/clear`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setHistory([]);
    } catch (err) {
      console.error('Error clearing history:', err);
    }
  };

  const getChannelIcon = (channel) => {
    switch (channel) {
      case 'email':
        return <Mail size={18} color="#10b981" />;
      case 'sms':
        return <MessageSquare size={18} color="#f59e0b" />;
      default:
        return <Bell size={18} color="#3b82f6" />;
    }
  };

  // Filter history list based on search bar keywords
  const filteredHistory = history.filter(item => 
    item.title?.toLowerCase().includes(search.toLowerCase()) ||
    item.message?.toLowerCase().includes(search.toLowerCase()) ||
    item.recipient?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className={isEmbed ? "" : "dashboard-container container py-5"} style={isEmbed ? {} : { minHeight: '80vh' }}>
      
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <History size={28} style={{ color: 'var(--primary-gold)' }} />
          <div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: '700' }}>
              {isEmbed ? "System Communication Logs" : "Communication Audit Trail"}
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              {isEmbed ? "Complete system audit logs of all user push, email, and SMS messages." : "Complete audit logs of all In-App, Email, and SMS notifications."}
            </p>
          </div>
        </div>

        {history.length > 0 && (
          <button 
            onClick={clearHistoryLog}
            className="btn btn-outline"
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '0.4rem', 
              height: '44px', 
              padding: '0 1rem', 
              fontSize: '0.85rem', 
              borderColor: '#ef4444', 
              color: '#ef4444' 
            }}
          >
            <Trash2 size={16} /> Clear Audit Trail
          </button>
        )}
      </div>

      {/* Search & Filter Bar */}
      <div className="card-box" style={{ border: 'none', borderRadius: '20px', padding: '1.5rem', marginBottom: '2rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', alignItems: 'center' }}>
          
          {/* Keyword Search */}
          <div style={{ position: 'relative' }}>
            <input 
              type="text"
              placeholder="Search title, message, recipient..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="currency-select"
              style={{ width: '100%', paddingLeft: '2.5rem', background: 'var(--bg-dark)', height: '44px' }}
            />
            <Search size={18} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          </div>

          {/* Channel Select */}
          <div>
            <select 
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              className="currency-select"
              style={{ width: '100%', background: 'var(--bg-dark)', height: '44px' }}
            >
              <option value="all">All Channels (Push/Email/SMS)</option>
              <option value="push">Push (In-App)</option>
              <option value="email">Email Notification</option>
              <option value="sms">SMS Notification</option>
            </select>
          </div>

          {/* Status Select */}
          <div>
            <select 
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="currency-select"
              style={{ width: '100%', background: 'var(--bg-dark)', height: '44px' }}
            >
              <option value="all">All Statuses (Success/Failure)</option>
              <option value="delivered">Delivered Successfully</option>
              <option value="failed">Delivery Failed</option>
            </select>
          </div>

          {/* Date Picker */}
          <div style={{ position: 'relative' }}>
            <input 
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="currency-select"
              style={{ width: '100%', background: 'var(--bg-dark)', height: '44px', color: 'var(--text-main)' }}
            />
          </div>

        </div>
      </div>

      {/* Main Table/Logs Display */}
      <div className="card-box" style={{ border: 'none', borderRadius: '20px', padding: '2rem' }}>
        {loading ? (
          <p style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Querying history logs...</p>
        ) : filteredHistory.length === 0 ? (
          <p style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>No communication logs match the filters.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '700px' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--glass-border)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '1rem 0.5rem' }}>Channel</th>
                  <th style={{ padding: '1rem 0.5rem' }}>Title & Description</th>
                  <th style={{ padding: '1rem 0.5rem' }}>Recipient</th>
                  <th style={{ padding: '1rem 0.5rem' }}>Status</th>
                  <th style={{ padding: '1rem 0.5rem' }}>Date & Time</th>
                </tr>
              </thead>
              <tbody>
                {filteredHistory.map((item) => (
                  <tr key={item.id} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                    {/* Channel */}
                    <td style={{ padding: '1rem 0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div style={{ background: 'var(--bg-dark)', padding: '0.4rem', borderRadius: '8px' }}>
                          {getChannelIcon(item.channel)}
                        </div>
                        <span style={{ textTransform: 'capitalize', fontWeight: '600', fontSize: '0.85rem' }}>{item.channel}</span>
                      </div>
                    </td>

                    {/* Title & Msg */}
                    <td style={{ padding: '1rem 0.5rem', maxWidth: '300px' }}>
                      <div style={{ fontWeight: '700', color: 'var(--text-main)' }}>{item.title}</div>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.2rem', lineHeight: '1.4' }}>{item.message}</div>
                      {item.error_message && (
                        <div style={{ fontSize: '0.75rem', color: '#dc2626', marginTop: '0.25rem', background: '#fee2e2', padding: '0.1rem 0.4rem', borderRadius: '4px', width: 'fit-content' }}>
                          Reason: {item.error_message}
                        </div>
                      )}
                    </td>

                    {/* Recipient */}
                    <td style={{ padding: '1rem 0.5rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      {item.recipient}
                    </td>

                    {/* Status */}
                    <td style={{ padding: '1rem 0.5rem' }}>
                      <span style={{ 
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                        padding: '0.2rem 0.6rem', 
                        borderRadius: '999px', 
                        fontSize: '0.75rem',
                        fontWeight: '600',
                        background: item.status === 'delivered' ? '#dcfce7' : '#fee2e2',
                        color: item.status === 'delivered' ? '#166534' : '#991b1b'
                      }}>
                        {item.status === 'delivered' ? <CheckCircle size={12} /> : <XCircle size={12} />}
                        {item.status.toUpperCase()}
                      </span>
                    </td>

                    {/* Date Time */}
                    <td style={{ padding: '1rem 0.5rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      {new Date(item.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
};

export default NotificationHistory;
