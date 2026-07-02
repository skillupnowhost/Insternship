import React, { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { ALL_CURRENCIES } from '../data/currencies';

import api from '../utils/api';

const Ticker = () => {
  // Marquee prices (simulating real-time fluctuations)
  const [marqueePrices, setMarqueePrices] = useState(() => {
    const initial = {};
    Object.keys(ALL_CURRENCIES).forEach(key => {
      initial[key] = { ...ALL_CURRENCIES[key], trendG: 'up', trendS: 'up' };
    });
    return initial;
  });

  useEffect(() => {
    const fetchPrices = async () => {
      try {
        const res = await api.get('/metals/prices');
        const goldUSD = res.data.gold;
        const silverUSD = res.data.silver;

        setMarqueePrices(prev => {
          const next = { ...prev };
          Object.keys(next).forEach(code => {
            const goldRatio = ALL_CURRENCIES[code].gold / ALL_CURRENCIES.USD.gold;
            const silverRatio = ALL_CURRENCIES[code].silver / ALL_CURRENCIES.USD.silver;
            
            const newGold = goldUSD * goldRatio;
            const newSilver = silverUSD * silverRatio;

            next[code] = {
              ...next[code],
              trendG: newGold >= prev[code].gold ? 'up' : 'down',
              trendS: newSilver >= prev[code].silver ? 'up' : 'down',
              gold: newGold,
              silver: newSilver
            };
          });
          return next;
        });
      } catch (err) {
        console.error('Error loading Ticker prices:', err);
      }
    };

    fetchPrices();
    const interval = setInterval(fetchPrices, 15000); // refresh every 15s
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="ticker-wrap">
      <div className="ticker">
        {[...Array(2)].map((_, i) => (
          <div key={i} className="ticker-content">
            {Object.entries(marqueePrices).map(([code, rates]) => (
              <div key={code} className="ticker-item">
                <span className="ticker-currency">{code}</span>
                <span className="ticker-metal gold" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  Gold: {rates.symbol}{rates.gold.toFixed(2)}
                  {rates.trendG === 'up' ? <TrendingUp size={14} color="#10b981" /> : <TrendingDown size={14} color="#ef4444" />}
                </span>
                <span className="ticker-metal silver" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  Silver: {rates.symbol}{rates.silver.toFixed(2)}
                  {rates.trendS === 'up' ? <TrendingUp size={14} color="#10b981" /> : <TrendingDown size={14} color="#ef4444" />}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

export default Ticker;
