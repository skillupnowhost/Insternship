import React from 'react';

const Footer = () => {
  const currentYear = new Date().getFullYear();
  return (
    <footer>
      <div className="footer-logo" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '1rem', color: 'var(--text-muted)' }}>
        <img src="/logo.png" alt="Au Emerald Logo" className="logo-icon" style={{ width: '24px' }} onError={(e) => e.target.style.display = 'none'} />
        <span>Au Emerald © {currentYear}. Secure Authentication System.</span>
      </div>
    </footer>
  );
};

export default Footer;
