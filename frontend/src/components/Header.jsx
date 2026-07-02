import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabaseClient';
import axios from 'axios';
import { 
  Shield, 
  LayoutDashboard, 
  Home, 
  TrendingUp, 
  FileText,
  Bell,
  Megaphone,
  History,
  Coins,
  X
} from 'lucide-react';

const API_BASE = 'http://localhost:5000/api/notifications';

const Header = () => {
  const { session, profile, isAdmin, currency, setCurrency } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  const fetchUnread = async () => {
    try {
      const token = session?.access_token;
      if (!token) return;
      const res = await axios.get(API_BASE, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(res.data);
    } catch (err) {
      console.error('Error fetching unread notifications in header:', err);
    }
  };

  useEffect(() => {
    if (session?.user) {
      fetchUnread();

      // Realtime listener for push notifications
      const channel = supabase
        .channel(`header-notifications-${session.user.id}`)
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${session.user.id}`
        }, () => {
          fetchUnread();
        })
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [session]);

  // Click outside listener to close dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const markAsRead = async (id) => {
    try {
      const token = session?.access_token;
      await axios.put(`${API_BASE}/${id}/read`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch (err) {
      console.error('Error marking as read from header:', err);
    }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;
  const topNotifications = notifications.slice(0, 5);

  return (
    <header className="app-header header-container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
      <Link to={session ? "/dashboard" : "/"} style={{ textDecoration: 'none', color: 'inherit', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <Shield size={28} color="var(--primary-gold)" />
        <h1 style={{ margin: 0, fontSize: '1.5rem', letterSpacing: '-0.5px' }}>Au Emerald</h1>
      </Link>
      
      {session && (
        <div className="header-nav" style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <select 
            value={currency} 
            onChange={(e) => setCurrency(e.target.value)} 
            className="currency-select"
          >
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
            <option value="GBP">GBP (£)</option>
            <option value="INR">INR (₹)</option>
            <option value="AUD">AUD (A$)</option>
            <option value="CAD">CAD (C$)</option>
            <option value="JPY">JPY (¥)</option>
          </select>

          {/* Notification Bell Dropdown */}
          <div style={{ position: 'relative' }} ref={dropdownRef}>
            <button 
              onClick={() => setShowDropdown(!showDropdown)} 
              className="btn btn-outline"
              style={{ 
                height: '44px', 
                width: '44px', 
                padding: 0, 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                position: 'relative'
              }}
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span style={{
                  position: 'absolute',
                  top: '-4px',
                  right: '-4px',
                  background: 'var(--primary-gold)',
                  color: 'var(--bg-darker)',
                  fontSize: '0.7rem',
                  fontWeight: 'bold',
                  height: '18px',
                  minWidth: '18px',
                  borderRadius: '999px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0 4px',
                  pointerEvents: 'none'
                }}>
                  {unreadCount}
                </span>
              )}
            </button>

            {showDropdown && (
              <div 
                className="animate-fade-in"
                style={{
                  position: 'absolute',
                  right: 0,
                  top: '52px',
                  width: '320px',
                  background: 'var(--bg-darker)',
                  border: '1px solid var(--glass-border)',
                  borderRadius: '20px',
                  boxShadow: '0 10px 25px rgba(0, 0, 0, 0.15)',
                  zIndex: 2000,
                  padding: '1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.75rem'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.5rem' }}>
                  <span style={{ fontWeight: '700', fontSize: '0.95rem' }}>Recent Alerts</span>
                  {unreadCount > 0 && <span style={{ fontSize: '0.75rem', color: 'var(--primary-gold)', fontWeight: 'bold' }}>{unreadCount} new</span>}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '250px', overflowY: 'auto' }}>
                  {topNotifications.length === 0 ? (
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textAlign: 'center', padding: '1rem 0' }}>No new notifications.</p>
                  ) : (
                    topNotifications.map(n => (
                      <div 
                        key={n.id} 
                        style={{ 
                          padding: '0.6rem 0.75rem', 
                          background: n.is_read ? 'transparent' : 'rgba(234, 222, 201, 0.1)', 
                          borderRadius: '12px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          gap: '0.5rem',
                          fontSize: '0.85rem'
                        }}
                      >
                        <div style={{ flex: 1, cursor: 'pointer' }} onClick={() => !n.is_read && markAsRead(n.id)}>
                          <div style={{ fontWeight: n.is_read ? '600' : '700', color: 'var(--text-main)' }}>{n.title}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>{n.message}</div>
                        </div>
                        {!n.is_read && (
                          <button 
                            onClick={() => markAsRead(n.id)}
                            style={{ background: 'none', border: 'none', color: 'var(--primary-gold)', cursor: 'pointer', padding: 0 }}
                            title="Mark Read"
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', borderTop: '1px solid var(--glass-border)', paddingTop: '0.5rem' }}>
                  <Link 
                    to="/notifications" 
                    onClick={() => setShowDropdown(false)}
                    style={{ textDecoration: 'none', color: 'var(--text-main)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.4rem 0.5rem', borderRadius: '8px' }}
                    className="interactive-list-item"
                  >
                    <Bell size={14} /> Notification Center
                  </Link>

                  <Link 
                    to="/announcements" 
                    onClick={() => setShowDropdown(false)}
                    style={{ textDecoration: 'none', color: 'var(--text-main)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.4rem 0.5rem', borderRadius: '8px' }}
                    className="interactive-list-item"
                  >
                    <Megaphone size={14} /> Announcement Board
                  </Link>
                </div>
              </div>
            )}
          </div>


          {profile?.kyc_status !== 'pending' && (
            <>
              <Link to="/market" className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem' }}>
                <TrendingUp size={16} /> Market
              </Link>
              <Link to="/ledger" className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem' }}>
                <FileText size={16} /> Ledger
              </Link>
              <Link to="/audit-log" className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem' }}>
                <History size={16} /> Audit Log
              </Link>
              <Link to="/home" className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem' }}>
                <Home size={16} /> Home
              </Link>
            </>
          )}
          <Link to="/dashboard" className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem' }}>
            <LayoutDashboard size={16} /> Settings
          </Link>
        </div>
      )}
    </header>
  );
};

export default Header;
