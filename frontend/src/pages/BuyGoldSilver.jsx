import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Coins, ChevronLeft, ShieldCheck, ArrowRight, Info, AlertTriangle } from 'lucide-react';
import api from '../utils/api';
import { ALL_COUNTRIES } from '../data/countries';
import { getStandardTaxRule } from '../utils/defaultTaxRules';

// Map country code → { currency code, symbol, USD exchange rate }
// Rates are approximate real-world figures for display conversion
const COUNTRY_CURRENCY_MAP = {
  AF: { code: 'AFN', symbol: '؋',   rate: 71.5 },
  AL: { code: 'ALL', symbol: 'L',   rate: 95.8 },
  DZ: { code: 'DZD', symbol: 'DA',  rate: 134.5 },
  AR: { code: 'ARS', symbol: '$',   rate: 900.0 },
  AM: { code: 'AMD', symbol: '֏',   rate: 387.0 },
  AU: { code: 'AUD', symbol: 'A$',  rate: 1.53 },
  AT: { code: 'EUR', symbol: '€',   rate: 0.92 },
  AZ: { code: 'AZN', symbol: '₼',   rate: 1.70 },
  BD: { code: 'BDT', symbol: '৳',   rate: 110.0 },
  BY: { code: 'BYR', symbol: 'Br',  rate: 3.26 },
  BE: { code: 'EUR', symbol: '€',   rate: 0.92 },
  BO: { code: 'BOB', symbol: 'Bs.', rate: 6.90 },
  BA: { code: 'BAM', symbol: 'KM',  rate: 1.80 },
  BR: { code: 'BRL', symbol: 'R$',  rate: 5.20 },
  BG: { code: 'BGN', symbol: 'лв',  rate: 1.80 },
  KH: { code: 'KHR', symbol: '៛',   rate: 4100.0 },
  CM: { code: 'XAF', symbol: 'Fr',  rate: 600.0 },
  CA: { code: 'CAD', symbol: 'C$',  rate: 1.37 },
  CL: { code: 'CLP', symbol: '$',   rate: 920.0 },
  CN: { code: 'CNY', symbol: '¥',   rate: 7.25 },
  CO: { code: 'COP', symbol: '$',   rate: 4000.0 },
  HR: { code: 'EUR', symbol: '€',   rate: 0.92 },
  CY: { code: 'EUR', symbol: '€',   rate: 0.92 },
  CZ: { code: 'CZK', symbol: 'Kč',  rate: 23.5 },
  DK: { code: 'DKK', symbol: 'kr',  rate: 6.90 },
  DO: { code: 'DOP', symbol: 'RD$', rate: 57.0 },
  EC: { code: 'USD', symbol: '$',   rate: 1.0 },
  EG: { code: 'EGP', symbol: 'E£',  rate: 48.0 },
  SV: { code: 'USD', symbol: '$',   rate: 1.0 },
  EE: { code: 'EUR', symbol: '€',   rate: 0.92 },
  FI: { code: 'EUR', symbol: '€',   rate: 0.92 },
  FR: { code: 'EUR', symbol: '€',   rate: 0.92 },
  GE: { code: 'GEL', symbol: '₾',   rate: 2.70 },
  DE: { code: 'EUR', symbol: '€',   rate: 0.92 },
  GR: { code: 'EUR', symbol: '€',   rate: 0.92 },
  GT: { code: 'GTQ', symbol: 'Q',   rate: 7.80 },
  HN: { code: 'HNL', symbol: 'L',   rate: 24.7 },
  HU: { code: 'HUF', symbol: 'Ft',  rate: 360.0 },
  IS: { code: 'ISK', symbol: 'kr',  rate: 138.0 },
  IN: { code: 'INR', symbol: '₹',   rate: 83.5 },
  ID: { code: 'IDR', symbol: 'Rp',  rate: 16000.0 },
  IR: { code: 'IRR', symbol: '﷼',   rate: 42000.0 },
  IE: { code: 'EUR', symbol: '€',   rate: 0.92 },
  IL: { code: 'ILS', symbol: '₪',   rate: 3.70 },
  IT: { code: 'EUR', symbol: '€',   rate: 0.92 },
  JP: { code: 'JPY', symbol: '¥',   rate: 157.0 },
  JO: { code: 'JOD', symbol: 'JD',  rate: 0.71 },
  KZ: { code: 'KZT', symbol: '₸',   rate: 450.0 },
  KE: { code: 'KES', symbol: 'KSh', rate: 130.0 },
  KR: { code: 'KRW', symbol: '₩',   rate: 1350.0 },
  LV: { code: 'EUR', symbol: '€',   rate: 0.92 },
  LB: { code: 'LBP', symbol: 'ل.ل', rate: 89500.0 },
  LT: { code: 'EUR', symbol: '€',   rate: 0.92 },
  LU: { code: 'EUR', symbol: '€',   rate: 0.92 },
  MY: { code: 'MYR', symbol: 'RM',  rate: 4.70 },
  MT: { code: 'EUR', symbol: '€',   rate: 0.92 },
  MX: { code: 'MXN', symbol: '$',   rate: 17.5 },
  MD: { code: 'MDL', symbol: 'L',   rate: 17.7 },
  ME: { code: 'EUR', symbol: '€',   rate: 0.92 },
  MA: { code: 'MAD', symbol: 'MAD', rate: 10.0 },
  NL: { code: 'EUR', symbol: '€',   rate: 0.92 },
  NZ: { code: 'NZD', symbol: 'NZ$', rate: 1.63 },
  NO: { code: 'NOK', symbol: 'kr',  rate: 10.7 },
  PK: { code: 'PKR', symbol: '₨',   rate: 278.0 },
  PA: { code: 'PAB', symbol: 'B/.',  rate: 1.0 },
  PE: { code: 'PEN', symbol: 'S/',  rate: 3.72 },
  PH: { code: 'PHP', symbol: '₱',   rate: 57.5 },
  PL: { code: 'PLN', symbol: 'zł',  rate: 3.98 },
  PT: { code: 'EUR', symbol: '€',   rate: 0.92 },
  RO: { code: 'RON', symbol: 'lei', rate: 4.60 },
  RU: { code: 'RUB', symbol: '₽',   rate: 90.0 },
  SA: { code: 'SAR', symbol: '﷼',   rate: 3.75 },
  SG: { code: 'SGD', symbol: 'S$',  rate: 1.35 },
  SK: { code: 'EUR', symbol: '€',   rate: 0.92 },
  SI: { code: 'EUR', symbol: '€',   rate: 0.92 },
  ZA: { code: 'ZAR', symbol: 'R',   rate: 18.5 },
  ES: { code: 'EUR', symbol: '€',   rate: 0.92 },
  LK: { code: 'LKR', symbol: 'Rs',  rate: 310.0 },
  SE: { code: 'SEK', symbol: 'kr',  rate: 10.6 },
  CH: { code: 'CHF', symbol: 'Fr',  rate: 0.91 },
  TW: { code: 'TWD', symbol: 'NT$', rate: 32.5 },
  TH: { code: 'THB', symbol: '฿',   rate: 36.0 },
  TN: { code: 'TND', symbol: 'DT',  rate: 3.15 },
  TR: { code: 'TRY', symbol: '₺',   rate: 32.5 },
  UA: { code: 'UAH', symbol: '₴',   rate: 38.0 },
  AE: { code: 'AED', symbol: 'د.إ', rate: 3.67 },
  GB: { code: 'GBP', symbol: '£',   rate: 0.79 },
  US: { code: 'USD', symbol: '$',   rate: 1.0 },
  UY: { code: 'UYU', symbol: '$U',  rate: 39.0 },
  UZ: { code: 'UZS', symbol: "so'm", rate: 12400.0 },
  VE: { code: 'VES', symbol: 'Bs.', rate: 36.5 },
  VN: { code: 'VND', symbol: '₫',   rate: 25000.0 },
};

// Get currency info for a given country code (defaults to USD if not mapped)
const getCountryCurrency = (countryCode) => {
  return COUNTRY_CURRENCY_MAP[countryCode?.toUpperCase()] || { code: 'USD', symbol: '$', rate: 1.0 };
};

const BuyGoldSilver = () => {
  const navigate = useNavigate();
  const { profile, formatVal, currencySymbol, currency, convertVal } = useAuth();

  // Component States
  const [selectedAsset, setSelectedAsset] = useState('gold'); // 'gold' | 'silver'
  const [purchaseAmount, setPurchaseAmount] = useState('');
  const [selectedCountry, setSelectedCountry] = useState('US');
  const [taxRulesList, setTaxRulesList] = useState([]);
  const [walletBalance, setWalletBalance] = useState(0);
  const [metalPrices, setMetalPrices] = useState({ gold: 2350.50, silver: 28.30 });
  const [showTaxBreakdown, setShowTaxBreakdown] = useState(true);
  const [successMsg, setSuccessMsg] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [loading, setLoading] = useState(true);

  // Live calculated tax properties from backend calculation route
  const [taxRate, setTaxRate] = useState(0);
  const [taxName, setTaxName] = useState('VAT/GST');
  const [taxAmount, setTaxAmount] = useState(0);
  const [totalPayable, setTotalPayable] = useState(0);
  const [calculatingTax, setCalculatingTax] = useState(false);

  // Load backend configurations and wallet balance
  useEffect(() => {
    const loadInitData = async () => {
      try {
        const [balanceRes, taxRes, priceRes] = await Promise.all([
          api.get('/wallet/balance'),
          api.get('/tax/rules'),
          api.get('/metals/prices')
        ]);
        setWalletBalance(parseFloat(balanceRes.data.balance));
        setTaxRulesList(taxRes.data);
        if (priceRes.data && priceRes.data.gold && priceRes.data.silver) {
          setMetalPrices({
            gold: parseFloat(priceRes.data.gold),
            silver: parseFloat(priceRes.data.silver)
          });
        }
        if (profile?.country_code) {
          setSelectedCountry(profile.country_code);
        }
      } catch (err) {
        console.error('Error loading initialization data on buy page:', err);
      } finally {
        setLoading(false);
      }
    };
    loadInitData();
  }, [profile]);

  // Fetch live calculated tax details from backend calculation API
  useEffect(() => {
    const calculateLiveTax = async () => {
      const amountVal = parseFloat(purchaseAmount) || 0;
      setCalculatingTax(true);
      try {
        const res = await api.post('/tax/calculate', {
          amount: amountVal,
          country_code: selectedCountry,
          asset_type: selectedAsset
        });
        setTaxRate(parseFloat(res.data.tax_percentage));
        setTaxName(res.data.tax_name);
        setTaxAmount(parseFloat(res.data.tax_amount));
        setTotalPayable(parseFloat(res.data.total_amount));
      } catch (err) {
        console.error('Error calculating live tax via API, executing client fallback:', err);
        // Clean local client fallback
        const fallbackRule = getStandardTaxRule(selectedCountry, '', selectedAsset);
        const rate = fallbackRule.tax_percentage;
        const name = fallbackRule.tax_name;
        
        let taxPercentage = rate;
        const isGoldExemptCountry = ['US', 'GB', 'DE', 'FR', 'ES', 'IT', 'CH', 'CA', 'SG', 'AU'].includes(selectedCountry.toUpperCase());
        if (selectedAsset === 'gold' && isGoldExemptCountry) {
          taxPercentage = 0;
        }
        
        const calculatedTax = amountVal * (taxPercentage / 100);
        setTaxRate(taxPercentage);
        setTaxName(selectedAsset === 'gold' && isGoldExemptCountry ? `${name} (Exempt)` : name);
        setTaxAmount(calculatedTax);
        setTotalPayable(amountVal + calculatedTax);
      } finally {
        setCalculatingTax(false);
      }
    };
    calculateLiveTax();
  }, [purchaseAmount, selectedCountry, selectedAsset]);

  const amountVal = parseFloat(purchaseAmount) || 0;

  // Derive the selected country's native currency info for the tax panel
  const countryCurrency = getCountryCurrency(selectedCountry);

  // Format a USD value into the selected country's local currency (for tax panel display only)
  const formatTaxVal = (usdVal) => {
    const num = parseFloat(usdVal) || 0;
    const converted = num * countryCurrency.rate;
    return `${countryCurrency.symbol}${converted.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${countryCurrency.code}`;
  };

  // Calculate equivalent metal weight
  // 1 Troy Ounce = 31.1035 Grams
  const metalPriceInUSD = selectedAsset === 'gold' ? metalPrices.gold : metalPrices.silver;
  // Convert live metal price to current selected currency
  const metalPriceInSelectedCurrency = convertVal(metalPriceInUSD, 'USD'); 
  const gramsReceived = amountVal > 0 
    ? (amountVal / metalPriceInSelectedCurrency) * 31.1035 
    : 0;

  const handlePurchase = async (e) => {
    e.preventDefault();
    if (amountVal <= 0) {
      setErrorMsg('Please enter a valid purchase amount.');
      return;
    }

    if (totalPayable > walletBalance) {
      setErrorMsg('Insufficient wallet balance to cover purchase and tax rules.');
      return;
    }

    try {
      // Post transaction to backend matching dynamic country and tax
      const res = await api.post('/wallet/deposit', {
        amount: amountVal,
        country_code: selectedCountry,
        asset_type: selectedAsset
      });

      setWalletBalance(parseFloat(res.data.balance));
      setSuccessMsg(`Successfully purchased ${gramsReceived.toFixed(4)}g of ${selectedAsset.toUpperCase()}! Total: ${formatVal(totalPayable)}.`);
      setErrorMsg(null);
      setPurchaseAmount('');
      setTimeout(() => setSuccessMsg(null), 6000);
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Bullion purchase failed.');
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh', color: 'var(--primary-gold)' }}>
        <h3>Loading Real-time Prices & Tax Systems...</h3>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '2rem 1rem', maxWidth: '1000px', margin: '0 auto' }}>
      {/* Page Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
        <button 
          onClick={() => navigate('/home')} 
          className="btn btn-outline" 
          style={{ width: '40px', height: '40px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%' }}
        >
          <ChevronLeft size={18} />
        </button>
        <div>
          <h2 style={{ margin: 0 }}>Buy Gold & Silver Bullion</h2>
          <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>Real-time precious metals acquisitions with automated international tax regulations</p>
        </div>
      </div>

      {/* Message Notifications */}
      {successMsg && (
        <div style={{ padding: '1rem', background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#166534', borderRadius: '12px', marginBottom: '1.5rem', display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <ShieldCheck size={20} color="#166534" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div style={{ padding: '1rem', background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', borderRadius: '12px', marginBottom: '1.5rem', display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <AlertTriangle size={20} color="#991b1b" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main Grid Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
        
        {/* Left Side: Purchase Input Panel */}
        <div className="dashboard-card" style={{ padding: '2rem' }}>
          <h3 style={{ marginTop: 0, marginBottom: '1.5rem' }}>Select Asset & Amount</h3>
          
          <form onSubmit={handlePurchase}>
            {/* Asset choice selection */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.75rem', fontWeight: '600' }}>Precious Metal Target</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div 
                  onClick={() => setSelectedAsset('gold')}
                  style={{
                    padding: '1.25rem',
                    background: selectedAsset === 'gold' ? 'rgba(234, 222, 201, 0.15)' : 'var(--bg-dark)',
                    border: selectedAsset === 'gold' ? '2px solid var(--primary-gold)' : '1px solid var(--glass-border)',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    textAlign: 'center',
                    transition: 'all 0.2s ease-in-out'
                  }}
                >
                  <Coins color={selectedAsset === 'gold' ? 'var(--primary-gold)' : '#ccc'} size={28} style={{ marginBottom: '0.5rem' }} />
                  <div style={{ fontWeight: '700', fontSize: '0.95rem' }}>Gold (XAU)</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                    {formatVal(convertVal(metalPrices.gold, 'USD'))} / oz
                  </div>
                </div>

                <div 
                  onClick={() => setSelectedAsset('silver')}
                  style={{
                    padding: '1.25rem',
                    background: selectedAsset === 'silver' ? 'rgba(234, 222, 201, 0.15)' : 'var(--bg-dark)',
                    border: selectedAsset === 'silver' ? '2px solid var(--primary-gold)' : '1px solid var(--glass-border)',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    textAlign: 'center',
                    transition: 'all 0.2s ease-in-out'
                  }}
                >
                  <Coins color={selectedAsset === 'silver' ? '#e2e8f0' : '#999'} size={28} style={{ marginBottom: '0.5rem' }} />
                  <div style={{ fontWeight: '700', fontSize: '0.95rem' }}>Silver (XAG)</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                    {formatVal(convertVal(metalPrices.silver, 'USD'))} / oz
                  </div>
                </div>
              </div>
            </div>

            {/* Wallet Balance Display */}
            <div style={{ padding: '0.75rem 1rem', background: 'rgba(255, 255, 255, 0.02)', borderRadius: '8px', border: '1px dashed var(--glass-border)', marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
              <span>Available Wallet Funds:</span>
              <span style={{ fontWeight: '700', color: 'var(--primary-gold)' }}>{formatVal(walletBalance)}</span>
            </div>

            {/* Input Amount */}
            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>Investment Amount ({currencySymbol})</label>
              <input 
                type="number" 
                step="0.01" 
                className="form-control"
                value={purchaseAmount}
                onChange={(e) => setPurchaseAmount(e.target.value)}
                placeholder="0.00"
                required
              />
            </div>



            {/* Weight Conversion Info Card */}
            {amountVal > 0 && (
              <div style={{ display: 'flex', gap: '0.75rem', padding: '1rem', background: 'rgba(197, 160, 89, 0.06)', borderLeft: '3px solid var(--primary-gold)', borderRadius: '4px', marginBottom: '1.5rem', fontSize: '0.85rem' }}>
                <Info size={16} color="var(--primary-gold)" style={{ flexShrink: 0, marginTop: '0.1rem' }} />
                <div>
                  <span style={{ fontWeight: '600' }}>Weight Calculation:</span> At spot price, you will receive approximately <strong style={{ color: 'var(--primary-gold)' }}>{gramsReceived.toFixed(4)} Grams</strong> ({ (gramsReceived / 31.1035).toFixed(4) } oz) of physical {selectedAsset.toUpperCase()}.
                </div>
              </div>
            )}

            {/* Submit Action */}
            <button 
              type="submit" 
              className="btn btn-primary" 
              style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', minHeight: '44px' }}
              disabled={amountVal <= 0 || totalPayable > walletBalance}
            >
              Purchase Bullion <ArrowRight size={16} />
            </button>
          </form>
        </div>

        {/* Right Side: Tax & Regulation Panel */}
        <div className="dashboard-card" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <h3 style={{ marginTop: 0, marginBottom: '0.5rem' }}>Tax & Regulations</h3>
            <p style={{ margin: '0 0 1.5rem 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              Select a country to instantly load automated regional VAT, GST, or Sales Tax rates
            </p>

            {/* Country Selector */}
            <div className="form-group" style={{ marginBottom: '0.75rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>Select Country / Region</label>
              <select 
                className="currency-select"
                style={{ width: '100%', background: 'var(--bg-dark)', height: '40px' }}
                value={selectedCountry}
                onChange={(e) => setSelectedCountry(e.target.value)}
              >
                {ALL_COUNTRIES.map(country => {
                  const dbRule = taxRulesList.find(r => r.country_code === country.code);
                  const rule = dbRule || getStandardTaxRule(country.code, country.name, selectedAsset);
                  return (
                    <option key={country.code} value={country.code}>
                      {country.name}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Active currency badge */}
            <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Showing in:</span>
              <span style={{
                fontSize: '0.78rem',
                fontWeight: '700',
                background: 'rgba(197, 160, 89, 0.12)',
                border: '1px solid rgba(197, 160, 89, 0.35)',
                color: 'var(--primary-gold)',
                borderRadius: '20px',
                padding: '2px 10px',
                letterSpacing: '0.5px'
              }}>
                {countryCurrency.symbol} {countryCurrency.code}
              </span>
            </div>

            {/* Toggle breakdown display */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
              <input 
                type="checkbox" 
                id="showTaxBreakdownCheckbox"
                checked={showTaxBreakdown}
                onChange={(e) => setShowTaxBreakdown(e.target.checked)}
                style={{ width: '16px', height: '16px', cursor: 'pointer' }}
              />
              <label htmlFor="showTaxBreakdownCheckbox" style={{ fontSize: '0.85rem', fontWeight: '500', cursor: 'pointer', color: 'var(--text-main)' }}>
                Show itemized tax breakdown
              </label>
            </div>

            {/* Live Calculation Preview Box */}
            <div style={{ padding: '1.25rem', background: 'rgba(0,0,0,0.15)', borderRadius: '12px', border: '1px solid var(--glass-border)' }}>
              <div style={{ borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.75rem', marginBottom: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: '700' }}>Active Regulation:</span>
                <span style={{ color: 'var(--primary-gold)', fontWeight: 'bold' }}>
                  {calculatingTax ? (
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Recalculating live tax...</span>
                  ) : (
                    `${selectedCountry} (${taxName}: ${taxRate}%)`
                  )}
                </span>
              </div>

              {showTaxBreakdown ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.9rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Asset Subtotal:</span>
                    <span>{formatTaxVal(amountVal)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>{taxName} Rate:</span>
                    <span>{taxRate}%</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed var(--glass-border)', paddingBottom: '0.5rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Calculated Tax Amount:</span>
                    <span style={{ color: 'var(--primary-gold)' }}>+{formatTaxVal(taxAmount)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '1rem', marginTop: '0.25rem' }}>
                    <span>Total Cost:</span>
                    <span style={{ color: 'var(--text-main)' }}>{formatTaxVal(totalPayable)}</span>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '1rem' }}>
                  <span>Total Cost (with Tax):</span>
                  <span style={{ color: 'var(--text-main)' }}>{formatTaxVal(totalPayable)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Legal Footnote */}
          <div style={{ marginTop: '2rem', fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: '1.4' }}>
            * Tax values shown are converted to the selected country's local currency. Standard precious metals regulations apply. VAT/GST exemption applies to investment-grade purity (≥99.5% Gold, ≥99.0% Silver).
          </div>
        </div>

      </div>
    </div>
  );
};

export default BuyGoldSilver;
