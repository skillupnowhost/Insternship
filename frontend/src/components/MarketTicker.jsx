import React, { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { ALL_CURRENCIES } from '../data/currencies';

import api from '../utils/api';

const MarketTicker = () => {
  const [prices, setPrices] = useState(() => {
    return {
      XAU: { name: 'Gold (oz)', price: 2350.50, change: 0.00, symbol: '$' },
      XAG: { name: 'Silver (oz)', price: 28.75, change: 0.00, symbol: '$' },
      EUR: { name: 'EUR/USD', price: 1.0850, change: 0.05, symbol: '$' },
      GBP: { name: 'GBP/USD', price: 1.2720, change: 0.18, symbol: '$' },
      INR: { name: 'USD/INR', price: 83.45, change: -0.08, symbol: '₹' },
      AUD: { name: 'AUD/USD', price: 0.6650, change: -0.15, symbol: '$' },
    };
  });

  useEffect(() => {
    const fetchPrices = async () => {
      try {
        const res = await api.get('/metals/prices');
        setPrices(prev => {
          const next = { ...prev };
          // Calculate mock changes if prices updated or small fluctuations
          const goldDiff = res.data.gold - prev.XAU.price;
          const silverDiff = res.data.silver - prev.XAG.price;
          
          next.XAU.change = prev.XAU.price > 0 ? (goldDiff / prev.XAU.price) * 100 : 0;
          next.XAG.change = prev.XAG.price > 0 ? (silverDiff / prev.XAG.price) * 100 : 0;
          
          next.XAU.price = res.data.gold;
          next.XAG.price = res.data.silver;
          
          // Random fluctuate fiat currencies slightly
          ['EUR', 'GBP', 'INR', 'AUD'].forEach(key => {
            const pct = (Math.random() - 0.5) * 0.001;
            next[key].price = Math.max(0.0001, next[key].price * (1 + pct));
            next[key].change = pct * 100;
          });

          return next;
        });
      } catch (err) {
        console.error('Error fetching live metal prices:', err);
      }
    };

    fetchPrices();
    const interval = setInterval(fetchPrices, 15000); // refresh every 15 seconds
    return () => clearInterval(interval);
  }, []);

  const items = Object.entries(prices).map(([key, item]) => {
    const isUp = item.change >= 0;
    const formattedPrice = key === 'XAU' || key === 'XAG' 
      ? item.price.toFixed(2) 
      : key === 'INR' 
      ? item.price.toFixed(2) 
      : item.price.toFixed(4);

    return (
      <div key={key} className="ticker-item" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0 1.5rem', whiteSpace: 'nowrap' }}>
        <span style={{ fontWeight: '600', color: 'var(--text-light)' }}>{item.name}</span>
        <span style={{ color: 'var(--primary-gold)', fontWeight: 'bold' }}>{item.symbol}{formattedPrice}</span>
        <span style={{ 
          display: 'inline-flex', 
          alignItems: 'center', 
          gap: '0.1rem', 
          fontSize: '0.8rem', 
          color: isUp ? 'var(--primary-emerald)' : '#ef4444',
          fontWeight: '600'
        }}>
          {isUp ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
          {isUp ? '+' : ''}{item.change.toFixed(2)}%
        </span>
      </div>
    );
  });

  return (
    <div className="ticker-wrap" style={{ 
      width: '100%', 
      overflow: 'hidden', 
      background: 'var(--bg-darker)', 
      borderBottom: '1px solid var(--glass-border)',
      height: '2.5rem',
      display: 'flex',
      alignItems: 'center',
      position: 'relative'
    }}>
      <div className="ticker" style={{ 
        display: 'flex',
        whiteSpace: 'nowrap',
        width: 'max-content'
      }}>
        {/* Render items twice to build a seamless looping effect */}
        <div style={{ display: 'inline-flex', animation: 'ticker-scroll 25s linear infinite' }}>
          {items}
        </div>
        <div style={{ display: 'inline-flex', animation: 'ticker-scroll 25s linear infinite' }}>
          {items}
        </div>
      </div>
    </div>
  );
};

export default MarketTicker;
