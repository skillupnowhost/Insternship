import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Megaphone, Calendar, Clock } from 'lucide-react';

const API_BASE = 'http://localhost:5000/api/notifications';

const Announcements = () => {
  const { session } = useAuth();
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAnnouncements = async () => {
    try {
      const token = session?.access_token;
      const res = await axios.get(`${API_BASE}/announcements`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAnnouncements(res.data);
    } catch (err) {
      console.error('Error fetching announcements:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session?.user) {
      fetchAnnouncements();
    }
  }, [session]);

  return (
    <div className="dashboard-container container py-5" style={{ minHeight: '80vh' }}>
      
      {/* Page Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '2.5rem' }}>
        <Megaphone size={28} style={{ color: 'var(--primary-gold)' }} />
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: '700' }}>Active Announcements</h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Latest updates, news, and official platform notifications from administration.</p>
        </div>
      </div>

      {loading ? (
        <p style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Loading announcement board...</p>
      ) : announcements.length === 0 ? (
        <div className="card-box" style={{ border: 'none', borderRadius: '20px', padding: '4rem 2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          <Megaphone size={48} style={{ margin: '0 auto 1.5rem', opacity: 0.3 }} />
          <p style={{ fontSize: '1.1rem', fontWeight: '600' }}>No Announcements</p>
          <p style={{ fontSize: '0.85rem', marginTop: '0.25rem' }}>There are no active announcements at this time.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {announcements.map((item) => (
            <div 
              key={item.id}
              className="card-box animate-fade-in"
              style={{ 
                border: 'none', 
                borderRadius: '20px', 
                padding: '2rem', 
                background: 'rgba(253, 253, 251, 0.7)',
                position: 'relative'
              }}
            >
              {/* Gold Ribbon Indicator */}
              <div style={{
                position: 'absolute',
                left: 0,
                top: 0,
                bottom: 0,
                width: '6px',
                background: 'var(--primary-gold)',
                borderRadius: '20px 0 0 20px'
              }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: '700', color: 'var(--text-main)' }}>
                  {item.title}
                </h3>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', color: 'var(--text-muted)', background: 'var(--bg-dark)', padding: '0.25rem 0.75rem', borderRadius: '999px' }}>
                  <Calendar size={14} />
                  <span>{new Date(item.created_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}</span>
                </div>
              </div>

              <p style={{ 
                color: 'var(--text-muted)', 
                lineHeight: '1.6', 
                fontSize: '0.95rem',
                whiteSpace: 'pre-wrap'
              }}>
                {item.description}
              </p>
            </div>
          ))}
        </div>
      )}

    </div>
  );
};

export default Announcements;
