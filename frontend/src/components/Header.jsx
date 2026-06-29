import React from 'react';
import { ShieldCheck } from 'lucide-react'; // Placeholder icon if no image provided

const Header = () => {
  return (
    <header>
      <div className="logo-container animate-fade-in">
        {/* Replace src with your uploaded logo path in the public folder e.g. /logo.png */}
        <img src="/logo.png" alt="Au Emerald Logo" className="logo-icon" onError={(e) => {
          e.target.style.display = 'none';
          e.target.nextSibling.style.display = 'block';
        }} />
        <ShieldCheck className="logo-icon" style={{ display: 'none', color: '#fbbf24' }} />
        <span>Au Emerald</span>
      </div>
    </header>
  );
};

export default Header;
