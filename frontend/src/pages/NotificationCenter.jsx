import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { supabase } from '../supabaseClient';
import { useAuth } from '../context/AuthContext';
import { 
  Bell, 
  CheckCircle, 
  Trash2, 
  Info, 
  ShieldAlert, 
  TrendingUp, 
  Check, 
  Mail, 
  MessageSquare,
  Clock
} from 'lucide-react';

const API_BASE = 'http://localhost:5000/api/notifications';

const NotificationCenter = () => {
  const { session, formatVal } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [alerts, setAlerts] = useState([]);

  const fetchNotifications = async () => {
    try {
      const token = session?.access_token;
      const res = await axios.get(API_BASE, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(res.data);
    } catch (err) {
      console.error('Error fetching notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSystemAlerts = async () => {
    try {
      const token = session?.access_token;
      const res = await axios.get(`${API_BASE}/alerts`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAlerts(res.data);
    } catch (err) {
      console.error('Error fetching system alerts:', err);
    }
  };

  useEffect(() => {
    if (session?.user) {
      fetchNotifications();
      fetchSystemAlerts();

      // Realtime subscription for push notifications
      const channel = supabase
        .channel(`user-notifications-${session.user.id}`)
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${session.user.id}`
        }, () => {
          fetchNotifications();
        })
        .subscribe();

      // Realtime subscription for system alerts
      const alertsChannel = supabase
        .channel('system-alerts-channel')
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'system_alerts'
        }, () => {
          fetchSystemAlerts();
        })
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
        supabase.removeChannel(alertsChannel);
      };
    }
  }, [session]);

  const markAsRead = async (id) => {
    try {
      const token = session?.access_token;
      await axios.put(`${API_BASE}/${id}/read`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(prev =>
        prev.map(n => (n.id === id ? { ...n, is_read: true } : n))
      );
    } catch (err) {
      console.error('Error marking as read:', err);
    }
  };

  const markAllAsRead = async () => {
    try {
      const token = session?.access_token;
      await axios.put(`${API_BASE}/read-all`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    } catch (err) {
      console.error('Error marking all as read:', err);
    }
  };

  const deleteNotification = async (id) => {
    try {
      const token = session?.access_token;
      await axios.delete(`${API_BASE}/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(prev => prev.filter(n => n.id !== id));
    } catch (err) {
      console.error('Error deleting notification:', err);
    }
  };

  const clearAllNotifications = async () => {
    if (!window.confirm('Are you sure you want to delete all in-app notifications?')) return;
    try {
      const token = session?.access_token;
      await axios.delete(`${API_BASE}/clear-all`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications([]);
    } catch (err) {
      console.error('Error clearing notifications:', err);
    }
  };

  const dismissAlert = (id) => {
    // Client-side dismiss/hide for system alerts
    setAlerts(prev => prev.filter(a => a.id !== id));
  };

  const getIcon = (type) => {
    switch (type) {
      case 'deposit':
        return <CheckCircle size={20} color="#166534" />;
      case 'withdrawal':
        return <Info size={20} color="#991b1b" />;
      case 'auto_savings':
        return <TrendingUp size={20} color="#b45309" />;
      case 'goal_completion':
        return <Bell size={20} color="#1d4ed8" />;
      case 'security':
        return <ShieldAlert size={20} color="#ef4444" />;
      default:
        return <Bell size={20} color="#6b7280" />;
    }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div className="dashboard-container container py-5" style={{ minHeight: '80vh' }}>
      
      {/* System Alerts Banner Container */}
      {alerts.length > 0 && (
        <div style={{ marginBottom: '2rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {alerts.map(alert => (
            <div 
              key={alert.id} 
              className="animate-fade-in"
              style={{ 
                background: alert.category === 'maintenance' ? 'rgba(217, 119, 6, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                border: '1px solid transparent',
                borderRadius: '16px',
                padding: '1.25rem 1.5rem',
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: '1rem',
                color: 'var(--text-main)'
              }}
            >
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <ShieldAlert 
                  size={24} 
                  color={alert.category === 'maintenance' ? '#d97706' : '#ef4444'} 
                  style={{ flexShrink: 0, marginTop: '0.15rem' }} 
                />
                <div>
                  <h4 style={{ fontWeight: '700', fontSize: '1rem', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    [{alert.category}] {alert.title}
                  </h4>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: '1.4' }}>{alert.message}</p>
                </div>
              </div>
              <button 
                onClick={() => dismissAlert(alert.id)}
                className="btn btn-outline"
                style={{ 
                  padding: '0.25rem 0.5rem', 
                  fontSize: '0.8rem', 
                  height: '32px', 
                  borderColor: 'rgba(0,0,0,0.1)',
                  color: 'var(--text-muted)'
                }}
              >
                Dismiss
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Grid Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '2rem' }}>
        
        {/* Main Notifications Card */}
        <div className="card-box" style={{ border: 'none', borderRadius: '20px', padding: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Bell size={28} style={{ color: 'var(--primary-gold)' }} />
              <div>
                <h2 style={{ fontSize: '1.5rem', fontWeight: '700' }}>In-App Notifications</h2>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  You have {unreadCount} unread message{unreadCount !== 1 ? 's' : ''}
                </p>
              </div>
            </div>

            {notifications.length > 0 && (
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button 
                  onClick={markAllAsRead} 
                  className="btn btn-outline"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', height: '40px', padding: '0 1rem', fontSize: '0.85rem' }}
                >
                  <Check size={16} /> Mark All Read
                </button>
                <button 
                  onClick={clearAllNotifications} 
                  className="btn btn-outline"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', height: '40px', padding: '0 1rem', fontSize: '0.85rem', borderColor: '#ef4444', color: '#ef4444' }}
                >
                  <Trash2 size={16} /> Delete All
                </button>
              </div>
            )}
          </div>

          {loading ? (
            <p style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Loading notifications...</p>
          ) : notifications.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '4rem 2rem', color: 'var(--text-muted)' }}>
              <Bell size={48} style={{ margin: '0 auto 1.5rem', opacity: 0.3 }} />
              <p style={{ fontSize: '1.1rem', fontWeight: '600' }}>All Caught Up!</p>
              <p style={{ fontSize: '0.85rem', marginTop: '0.25rem' }}>You do not have any notification alerts at this moment.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {notifications.map(n => (
                <div 
                  key={n.id}
                  className="interactive-list-item"
                  style={{
                    background: n.is_read ? 'rgba(253, 253, 251, 0.4)' : 'rgba(234, 222, 201, 0.15)',
                    border: '1px solid transparent',
                    borderRadius: '16px',
                    padding: '1.25rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '1.5rem',
                    transition: 'all 0.2s ease',
                    position: 'relative'
                  }}
                >
                  {/* Unread Indicator Bar */}
                  {!n.is_read && (
                    <div style={{
                      position: 'absolute',
                      left: 0,
                      top: '12%',
                      height: '76%',
                      width: '4px',
                      background: 'var(--primary-gold)',
                      borderRadius: '0 4px 4px 0'
                    }} />
                  )}

                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                    <div style={{ 
                      background: 'var(--bg-darker)', 
                      padding: '0.6rem', 
                      borderRadius: '12px', 
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      {getIcon(n.type)}
                    </div>

                    <div>
                      <h4 style={{ 
                        fontWeight: n.is_read ? '600' : '700', 
                        fontSize: '1rem', 
                        color: 'var(--text-main)',
                        marginBottom: '0.25rem'
                      }}>
                        {n.title}
                      </h4>
                      <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: '1.4', marginBottom: '0.5rem' }}>
                        {n.message}
                      </p>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        <Clock size={12} />
                        <span>{new Date(n.created_at).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
                    {!n.is_read && (
                      <button 
                        onClick={() => markAsRead(n.id)}
                        className="btn btn-outline"
                        style={{ height: '36px', width: '36px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        title="Mark as Read"
                      >
                        <Check size={16} />
                      </button>
                    )}
                    <button 
                      onClick={() => deleteNotification(n.id)}
                      className="btn btn-outline"
                      style={{ height: '36px', width: '36px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', borderColor: 'rgba(239, 68, 68, 0.2)', color: '#ef4444' }}
                      title="Delete Notification"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default NotificationCenter;
