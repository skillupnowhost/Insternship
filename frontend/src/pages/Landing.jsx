import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Coins, Globe, Target, Shield, Landmark, Award, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ALL_CURRENCIES } from '../data/currencies';
import HistoricalChart from '../components/HistoricalChart';
import api from '../utils/api';

const Landing = () => {
  const { session } = useAuth();
  
  // Market Data State
  const [rates, setRates] = useState(() => {
    // Generate initial exchange rates relative to USD base
    const initial = {};
    Object.keys(ALL_CURRENCIES).forEach(code => {
      // Calculate rate relative to USD
      initial[code] = ALL_CURRENCIES[code].gold / ALL_CURRENCIES['USD'].gold;
    });
    return initial;
  });

  const [metalPrices, setMetalPrices] = useState(ALL_CURRENCIES);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [loading, setLoading] = useState(false);

  // Currency Converter State
  const [baseCurrency, setBaseCurrency] = useState('USD');
  const [targetCurrency, setTargetCurrency] = useState('EUR');
  const [convAmount, setConvAmount] = useState('1000');
  const [convertedResult, setConvertedResult] = useState(null);

  // Country Metal Prices State
  const [selectedCountry, setSelectedCountry] = useState('US');
  const [selectedUnit, setSelectedUnit] = useState('Gram'); // Gram, 10 Gram, Ounce, Kilogram

  const countryCurrencies = {
    US: { name: 'United States', code: 'USD' },
    IN: { name: 'India', code: 'INR' },
    GB: { name: 'United Kingdom', code: 'GBP' },
    EU: { name: 'Eurozone', code: 'EUR' },
    AE: { name: 'United Arab Emirates', code: 'AED' },
    CA: { name: 'Canada', code: 'CAD' },
    AU: { name: 'Australia', code: 'AUD' },
    JP: { name: 'Japan', code: 'JPY' }
  };

  // Dynamically update exchange rates & metal prices (simulating live fluctuations)
  const refreshMarketData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/metals/prices');
      const goldUSD = res.data.gold;
      const silverUSD = res.data.silver;

      setMetalPrices(() => {
        const next = {};
        Object.keys(ALL_CURRENCIES).forEach(code => {
          const goldRatio = ALL_CURRENCIES[code].gold / ALL_CURRENCIES.USD.gold;
          const silverRatio = ALL_CURRENCIES[code].silver / ALL_CURRENCIES.USD.silver;
          
          next[code] = {
            ...ALL_CURRENCIES[code],
            gold: goldUSD * goldRatio,
            silver: silverUSD * silverRatio
          };
        });
        return next;
      });

      // Update exchange rates
      setRates(prev => {
        const next = { ...prev };
        Object.keys(next).forEach(code => {
          if (code === 'USD') return;
          const fluctuation = (Math.random() - 0.5) * 0.001;
          next[code] = Math.max(0.001, next[code] + fluctuation);
        });
        return next;
      });

      setLastUpdated(new Date(res.data.lastUpdated));
    } catch (err) {
      console.error('Error fetching market rates:', err);
    } finally {
      setLoading(false);
    }
  };

  // Auto-refresh every 15 seconds
  useEffect(() => {
    refreshMarketData();
    const timer = setInterval(() => {
      refreshMarketData();
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  // Update real-time conversion result
  useEffect(() => {
    const amountFloat = parseFloat(convAmount);
    if (isNaN(amountFloat) || amountFloat <= 0) {
      setConvertedResult(null);
      return;
    }

    // Convert Base to Target via XAU exchange rate relation
    const baseToUsd = 1 / rates[baseCurrency];
    const usdToTarget = rates[targetCurrency];
    const result = amountFloat * baseToUsd * usdToTarget;

    setConvertedResult(result);
  }, [baseCurrency, targetCurrency, convAmount, rates]);

  // Metal Price Calculations based on Units
  // 1 Troy Ounce = 31.1035 Grams
  const calculatePriceByUnit = (pricePerOunce, unit) => {
    const troyOunceToGrams = 31.1035;
    switch (unit) {
      case 'Gram':
        return pricePerOunce / troyOunceToGrams;
      case '10 Gram':
        return (pricePerOunce / troyOunceToGrams) * 10;
      case 'Kilogram':
        return (pricePerOunce / troyOunceToGrams) * 1000;
      case 'Ounce':
      default:
        return pricePerOunce;
    }
  };

  const currentCountry = countryCurrencies[selectedCountry];
  const currentMetal = metalPrices[currentCountry.code];

  const goldPriceUnit = calculatePriceByUnit(currentMetal.gold, selectedUnit);
  const silverPriceUnit = calculatePriceByUnit(currentMetal.silver, selectedUnit);

  return (
    <div className="landing-container" style={{ padding: 0 }}>
      {/* 2. Hero Section */}
      <div className="hero-section" style={{ padding: '3rem 2rem' }}>
        <div className="hero-content animate-fade-in" style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
          <div className="badge"><Landmark size={14} /> Market Intelligence Hub</div>
          <h1 className="hero-title">Real-Time <span className="text-gradient-gold">Gold</span> & <span className="text-gradient-silver">Silver</span> Market</h1>
          <p className="hero-subtitle">Track physical precious metal values, convert major global currencies, and monitor market price histories dynamically.</p>
          
          <div className="hero-buttons" style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to={session ? "/home" : "/register"} className="btn btn-primary" style={{ width: 'auto', padding: '1rem 2rem' }}>
              {session ? 'Go to Wallet Dashboard' : 'Open Savings Account'} <ArrowRight size={20} />
            </Link>
          </div>
        </div>
      </div>

      <div className="home-dashboard" style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem 1.5rem', width: '100%' }}>
        {/* 3. Interactive Historical charts */}
        <HistoricalChart />

        {/* 4. Live Exchange Rates & Country Metal Prices Grid */}
        <div className="dashboard-grid" style={{ marginBottom: '3rem' }}>
          
          {/* Currency Exchange rates Card */}
          <div className="dashboard-card">
            <div className="card-header" style={{ borderBottom: '1px solid var(--glass-border)', paddingBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Globe size={20} color="var(--primary-gold)" />
                <h3 style={{ margin: 0 }}>Currency Exchange rates</h3>
              </div>
              <button 
                onClick={refreshMarketData} 
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.85rem' }}
              >
                <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              </button>
            </div>

            {/* Convertor inputs */}
            <div style={{ marginTop: '1.5rem' }}>
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem' }}>Convert From</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <select 
                    className="form-control" 
                    value={baseCurrency} 
                    onChange={(e) => setBaseCurrency(e.target.value)} 
                    style={{ flex: 1, padding: '0.5rem', borderRadius: '4px' }}
                  >
                    {Object.keys(ALL_CURRENCIES).map(code => (
                      <option key={code} value={code}>{code}</option>
                    ))}
                  </select>
                  <input 
                    type="number" 
                    className="form-control" 
                    value={convAmount} 
                    onChange={(e) => setConvAmount(e.target.value)} 
                    placeholder="0.00" 
                    style={{ flex: 2, padding: '0.5rem', borderRadius: '4px' }} 
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem' }}>Convert To</label>
                <select 
                  className="form-control" 
                  value={targetCurrency} 
                  onChange={(e) => setTargetCurrency(e.target.value)}
                  style={{ width: '100%', padding: '0.5rem', borderRadius: '4px' }}
                >
                  {Object.keys(ALL_CURRENCIES).map(code => (
                    <option key={code} value={code}>{code}</option>
                  ))}
                </select>
              </div>

              {/* Conversion Result display */}
              {convertedResult !== null ? (
                <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.03)', borderRadius: '4px', textAlign: 'center', marginBottom: '1rem', border: '1px solid var(--glass-border)' }}>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {parseFloat(convAmount).toLocaleString()} {baseCurrency} =
                  </div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 'bold', color: 'var(--primary-gold)', margin: '0.2rem 0' }}>
                    {convertedResult.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {targetCurrency} (Rate: {(rates[targetCurrency] / rates[baseCurrency]).toFixed(4)})
                  </div>
                </div>
              ) : (
                <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.01)', borderRadius: '4px', textAlign: 'center', color: 'var(--text-muted)', marginBottom: '1rem', fontSize: '0.85rem' }}>
                  Enter an amount to see conversion rates
                </div>
              )}

              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0, textAlign: 'right' }}>
                Last synced: {lastUpdated.toLocaleTimeString()}
              </p>
            </div>
          </div>

          {/* Country-wise Metal Prices Card */}
          <div className="dashboard-card">
            <div className="card-header" style={{ borderBottom: '1px solid var(--glass-border)', paddingBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Landmark size={20} color="var(--primary-gold)" />
                <h3 style={{ margin: 0 }}>Country Metal Rates</h3>
              </div>
            </div>

            {/* Country Selector */}
            <div style={{ marginTop: '1.5rem' }}>
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem' }}>Select Country</label>
                <select 
                  className="form-control" 
                  value={selectedCountry} 
                  onChange={(e) => setSelectedCountry(e.target.value)}
                  style={{ width: '100%', padding: '0.5rem', borderRadius: '4px' }}
                >
                  {Object.keys(countryCurrencies).map(code => (
                    <option key={code} value={code}>{countryCurrencies[code].name}</option>
                  ))}
                </select>
              </div>

              {/* Unit Selector */}
              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem' }}>Select Unit</label>
                <div style={{ display: 'flex', gap: '0.25rem' }}>
                  {['Gram', '10 Gram', 'Ounce', 'Kilogram'].map(unit => (
                    <button
                      key={unit}
                      onClick={() => setSelectedUnit(unit)}
                      style={{
                        flex: 1,
                        background: selectedUnit === unit ? 'var(--primary-gold)' : 'transparent',
                        color: selectedUnit === unit ? 'var(--bg-dark)' : 'var(--text-muted)',
                        border: '1px solid var(--primary-silver)',
                        borderRadius: '4px',
                        padding: '0.4rem 0',
                        fontSize: '0.75rem',
                        cursor: 'pointer',
                        fontWeight: 'bold',
                        transition: 'all 0.2s'
                      }}
                    >
                      {unit}
                    </button>
                  ))}
                </div>
              </div>

              {/* Metal prices list */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                
                {/* Gold Price Card */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', background: 'rgba(212,175,55,0.05)', borderRadius: '4px', border: '1px solid rgba(212,175,55,0.2)' }}>
                  <div>
                    <div style={{ fontWeight: 'bold', color: 'var(--primary-gold)', fontSize: '0.9rem' }}>Gold Price ({selectedUnit})</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                      Currency: {currentCountry.code}
                    </div>
                  </div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 'bold', color: 'var(--text-light)' }}>
                    {metalPrices[currentCountry.code].symbol}
                    {goldPriceUnit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                </div>

                {/* Silver Price Card */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', background: 'rgba(255,255,255,0.03)', borderRadius: '4px', border: '1px solid var(--glass-border)' }}>
                  <div>
                    <div style={{ fontWeight: 'bold', color: 'var(--text-light)', fontSize: '0.9rem' }}>Silver Price ({selectedUnit})</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                      Currency: {currentCountry.code}
                    </div>
                  </div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 'bold', color: 'var(--primary-silver)' }}>
                    {metalPrices[currentCountry.code].symbol}
                    {silverPriceUnit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                </div>

              </div>

              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '1.5rem', textAlign: 'right', margin: '1.5rem 0 0 0' }}>
                Auto-updates every 10s • Last: {lastUpdated.toLocaleTimeString()}
              </p>
            </div>
          </div>

        </div>

        {/* Features Overview */}
        <div className="features-grid" style={{ marginBottom: '2rem' }}>
          <div className="feature-card">
            <Target size={32} className="feature-icon" />
            <h3>Goal-Based Savings</h3>
            <p>Set a target and automate your deposits to reach your financial goals.</p>
          </div>
          <div className="feature-card">
            <Shield size={32} className="feature-icon" />
            <h3>Fully Secure & Compliant</h3>
            <p>Bank-grade security, 2FA, and strict KYC protocols keep your assets safe.</p>
          </div>
          <div className="feature-card">
            <Award size={32} className="feature-icon" />
            <h3>Loyalty Rewards</h3>
            <p>Earn points on every transaction and climb the tiers for exclusive benefits.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Landing;
