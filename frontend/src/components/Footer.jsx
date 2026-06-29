import React from 'react';

const Footer = () => {
  const currentYear = new Date().getFullYear();
  return (
    <footer>
      <div className="logo-container" style={{ fontSize: '1rem' }}>
        <img src="/logo.png" alt="Au Emerald Logo" className="logo-icon" style={{ width: '24px' }} onError={(e) => e.target.style.display = 'none'} />
        <span>Au Emerald © {currentYear}. Secure Authentication System.</span>
      </div>
    </footer>
  );
};

export default Footer;
