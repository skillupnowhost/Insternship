import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Target, TrendingUp, Award, Calendar, ChevronLeft, ChevronRight, Coins, Wallet, ArrowUpRight, ArrowDownRight, RefreshCw, X, Download, Search, Filter, ShieldAlert } from 'lucide-react';
import api from '../utils/api';
import { supabase } from '../supabaseClient';
import { generateReportPDF } from '../utils/reportService';
import { ALL_COUNTRIES } from '../data/countries';
import { getStandardTaxRule } from '../utils/defaultTaxRules';

const Home = () => {
  const { profile, formatVal, currencySymbol, currency, convertVal } = useAuth();
  
  // Dashboard Data State
  const [walletBalance, setWalletBalance] = useState(0);
  const [activeTaxRule, setActiveTaxRule] = useState(null);
  const [taxRulesList, setTaxRulesList] = useState([]);
  const [selectedTaxRule, setSelectedTaxRule] = useState(null);
  const [selectedAssetType, setSelectedAssetType] = useState('gold');
  const [showTaxBreakdown, setShowTaxBreakdown] = useState(true);
  const [transactions, setTransactions] = useState([]);
  const [plans, setPlans] = useState([]);
  const [goals, setGoals] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Feedback Messages
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  
  // Modal Visibility State
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [showNewPlanModal, setShowNewPlanModal] = useState(false);
  const [showNewGoalModal, setShowNewGoalModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [showLoyaltyModal, setShowLoyaltyModal] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState(null);
  
  const loyaltyPoints = 2450;
  const getLoyaltyTier = (pts) => {
    if (pts >= 5000) return { name: 'PLATINUM', next: null, limit: null, color: '#E5E4E2' };
    if (pts >= 2500) return { name: 'DIAMOND', next: 'PLATINUM', limit: 5000, color: '#B9F2FF' };
    if (pts >= 1000) return { name: 'RUBY', next: 'DIAMOND', limit: 2500, color: '#E0115F' };
    return { name: 'BRONZE', next: 'RUBY', limit: 1000, color: '#CD7F32' };
  };
  
  // Form Inputs
  const [depositAmount, setDepositAmount] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [planAmount, setPlanAmount] = useState('');
  const [planFrequency, setPlanFrequency] = useState('daily');
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [transferAmount, setTransferAmount] = useState('');

  // Transaction Log / Filtering & Pagination State
  const [activeTxTab, setActiveTxTab] = useState('unified'); // unified, deposits, withdrawals, statement
  const [txSearch, setTxSearch] = useState('');
  const [txTypeFilter, setTxTypeFilter] = useState('all');
  const [txStartDate, setTxStartDate] = useState('');
  const [txEndDate, setTxEndDate] = useState('');
  const [txSort, setTxSort] = useState('newest');
  
  const [txPage, setTxPage] = useState(1);
  const [txLimit] = useState(10);
  const [txTotalCount, setTxTotalCount] = useState(0);

  // Buy Gold & Silver Preview Card State
  const [buyPreviewAsset, setBuyPreviewAsset] = useState('gold');
  const [buyPreviewAmount, setBuyPreviewAmount] = useState('');
  const [metalPrices, setMetalPrices] = useState({ gold: 2350.50, silver: 28.30 });
  const [buyPreviewTaxRate, setBuyPreviewTaxRate] = useState(0);
  const [buyPreviewTaxName, setBuyPreviewTaxName] = useState('VAT/GST');
  const [buyPreviewTaxAmount, setBuyPreviewTaxAmount] = useState(0);
  const [buyPreviewTotal, setBuyPreviewTotal] = useState(0);
  const [buyPreviewCalcing, setBuyPreviewCalcing] = useState(false);

  // Statement State
  const [stmtStartDate, setStmtStartDate] = useState('');
  const [stmtEndDate, setStmtEndDate] = useState('');
  const [stmtPreviewData, setStmtPreviewData] = useState([]);
  const [stmtLoading, setStmtLoading] = useState(false);
  const [stmtSummary, setStmtSummary] = useState({
    startingBalance: 0,
    totalDeposits: 0,
    totalWithdrawals: 0,
    endingBalance: 0
  });

  const fetchTransactionsData = async () => {
    try {
      let typeParam = txTypeFilter;
      if (activeTxTab === 'deposits') typeParam = 'deposit';
      else if (activeTxTab === 'withdrawals') typeParam = 'withdrawal';

      const txRes = await api.get('/wallet/transactions', {
        params: {
          page: txPage,
          limit: txLimit,
          type: typeParam,
          startDate: txStartDate,
          endDate: txEndDate,
          search: txSearch,
          sort: txSort
        }
      });
      setTransactions(txRes.data.transactions);
      setTxTotalCount(txRes.data.totalCount);
    } catch (err) {
      console.error('Error fetching transactions:', err);
    }
  };

  const fetchSystemAlerts = async () => {
    try {
      const res = await api.get('/notifications/alerts');
      setAlerts(res.data);
    } catch (err) {
      console.error('Error fetching system alerts in dashboard:', err);
    }
  };

  // Fetch all dashboard data
  const fetchDashboardData = async () => {
    try {
      const balanceRes = await api.get('/wallet/balance');
      const plansRes = await api.get('/wallet/savings-plans');
      const goalsRes = await api.get('/wallet/goals');

      setWalletBalance(parseFloat(balanceRes.data.balance));
      setPlans(plansRes.data);
      setGoals(goalsRes.data);
      setError(null);

      // Fetch active tax rules
      try {
        const taxRes = await api.get('/tax/rules');
        setTaxRulesList(taxRes.data);
        const rule = taxRes.data.find(r => r.country_code === profile?.country_code);
        if (rule) {
          setActiveTaxRule(rule);
          setSelectedTaxRule(rule);
        } else if (profile?.country_code) {
          const fallback = getStandardTaxRule(profile.country_code, profile.country, selectedAssetType);
          setActiveTaxRule(fallback);
          setSelectedTaxRule(fallback);
        } else {
          setActiveTaxRule(null);
          setSelectedTaxRule(null);
        }
      } catch (taxErr) {
        console.error('Error fetching tax rules:', taxErr);
      }

      await fetchTransactionsData();
      await fetchSystemAlerts();
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError('Could not sync with Supabase wallet. Please check if tables are created.');
    } finally {
      setLoading(false);
    }
  };

  const updateSelectedTaxRule = (countryCode, assetType) => {
    if (!countryCode) {
      setSelectedTaxRule(null);
      return;
    }
    const dbRule = taxRulesList.find(r => r.country_code === countryCode);
    const isGoldExemptCountry = ['US', 'GB', 'DE', 'FR', 'ES', 'IT', 'CH', 'CA', 'SG', 'AU'].includes(countryCode.toUpperCase());

    if (dbRule) {
      if (assetType === 'gold' && isGoldExemptCountry) {
        setSelectedTaxRule({
          ...dbRule,
          tax_name: `${dbRule.tax_name} (Exempt)`,
          tax_percentage: 0
        });
      } else {
        setSelectedTaxRule(dbRule);
      }
    } else {
      const countryObj = ALL_COUNTRIES.find(c => c.code === countryCode);
      const fallbackRule = getStandardTaxRule(countryCode, countryObj ? countryObj.name : '', assetType);
      setSelectedTaxRule(fallbackRule);
    }
  };

  useEffect(() => {
    if (profile) {
      const rule = taxRulesList.find(r => r.country_code === profile?.country_code);
      if (rule) {
        setActiveTaxRule(rule);
        setSelectedTaxRule(rule);
      } else if (profile?.country_code) {
        const fallback = getStandardTaxRule(profile.country_code, profile.country, selectedAssetType);
        setActiveTaxRule(fallback);
        setSelectedTaxRule(fallback);
      }
    }
  }, [profile, taxRulesList, selectedAssetType]);

  useEffect(() => {
    fetchDashboardData();

    // Load live metal prices for the buy preview card
    api.get('/metals/prices').then(res => {
      if (res.data?.gold && res.data?.silver) {
        setMetalPrices({
          gold: parseFloat(res.data.gold),
          silver: parseFloat(res.data.silver)
        });
      }
    }).catch(() => {});

    // Realtime subscription for active system alerts
    const alertsChannel = supabase
      .channel('dashboard-alerts')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'system_alerts'
      }, () => {
        fetchSystemAlerts();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(alertsChannel);
    };
  }, []);

  // Fetch transactions dynamically when page/filters change
  useEffect(() => {
    fetchTransactionsData();
  }, [txPage, txTypeFilter, txStartDate, txEndDate, txSearch, txSort, activeTxTab]);

  // Reset page & filters when switching tabs
  useEffect(() => {
    setTxPage(1);
    setTxSearch('');
    setTxStartDate('');
    setTxEndDate('');
    setTxTypeFilter('all');
    setTxSort('newest');
  }, [activeTxTab]);

  // Live tax recalculation for the Buy preview card
  useEffect(() => {
    const amt = parseFloat(buyPreviewAmount) || 0;
    setBuyPreviewCalcing(true);
    api.post('/tax/calculate', {
      amount: amt,
      country_code: profile?.country_code || 'US',
      asset_type: buyPreviewAsset
    }).then(res => {
      setBuyPreviewTaxRate(parseFloat(res.data.tax_percentage));
      setBuyPreviewTaxName(res.data.tax_name);
      setBuyPreviewTaxAmount(parseFloat(res.data.tax_amount));
      setBuyPreviewTotal(parseFloat(res.data.total_amount));
    }).catch(() => {
      // Fallback using the already-imported getStandardTaxRule utility
      const rule = getStandardTaxRule(profile?.country_code || 'US', '', buyPreviewAsset);
      const tax = amt * (rule.tax_percentage / 100);
      setBuyPreviewTaxRate(rule.tax_percentage);
      setBuyPreviewTaxName(rule.tax_name);
      setBuyPreviewTaxAmount(tax);
      setBuyPreviewTotal(amt + tax);
    }).finally(() => setBuyPreviewCalcing(false));
  }, [buyPreviewAmount, buyPreviewAsset, profile]);

  // Display success message briefly
  const triggerSuccess = (msg) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(null), 4000);
  };

  // 1. Handle Deposit
  const handleDeposit = async (e) => {
    e.preventDefault();
    const amount = parseFloat(depositAmount);
    if (isNaN(amount) || amount <= 0) {
      setError('Please enter a valid deposit amount.');
      return;
    }

    try {
      const res = await api.post('/wallet/deposit', { 
        amount,
        country_code: selectedTaxRule?.country_code,
        asset_type: selectedAssetType
      });
      setWalletBalance(parseFloat(res.data.balance));
      await fetchTransactionsData();
      setShowDepositModal(false);
      setDepositAmount('');
      setError(null);
      triggerSuccess(`Successfully deposited $${amount.toFixed(2)} to your wallet!`);
    } catch (err) {
      setError(err.response?.data?.error || 'Deposit failed.');
    }
  };

  // 2. Handle Withdrawal
  const handleWithdraw = async (e) => {
    e.preventDefault();
    const amount = parseFloat(withdrawAmount);
    if (isNaN(amount) || amount <= 0) {
      setError('Please enter a valid withdrawal amount.');
      return;
    }

    try {
      const res = await api.post('/wallet/withdraw', { 
        amount,
        country_code: selectedTaxRule?.country_code,
        asset_type: selectedAssetType
      });
      setWalletBalance(parseFloat(res.data.balance));
      await fetchTransactionsData();
      setShowWithdrawModal(false);
      setWithdrawAmount('');
      setError(null);
      triggerSuccess(`Successfully withdrew $${res.data.amountReturned.toFixed(2)} (Fee: $${res.data.fee.toFixed(2)})!`);
    } catch (err) {
      setError(err.response?.data?.error || 'Withdrawal failed.');
    }
  };

  // 3. Handle Create Auto Plan
  const handleCreatePlan = async (e) => {
    e.preventDefault();
    const amount = parseFloat(planAmount);
    if (isNaN(amount) || amount <= 0) {
      setError('Please enter a valid savings amount.');
      return;
    }

    try {
      const res = await api.post('/wallet/savings-plans', { amount, frequency: planFrequency });
      setPlans(prev => [res.data.plan, ...prev]);
      setShowNewPlanModal(false);
      setPlanAmount('');
      setError(null);
      triggerSuccess(`Created new ${planFrequency} savings plan of $${amount.toFixed(2)}!`);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create savings plan.');
    }
  };

  // 4. Handle Create Goal
  const handleCreateGoal = async (e) => {
    e.preventDefault();
    const target = parseFloat(goalTarget);
    if (!goalName.trim()) {
      setError('Please enter a goal name.');
      return;
    }
    if (isNaN(target) || target <= 0) {
      setError('Please enter a valid target amount.');
      return;
    }

    try {
      const res = await api.post('/wallet/goals', { name: goalName, targetAmount: target });
      setGoals(prev => [res.data.goal, ...prev]);
      setShowNewGoalModal(false);
      setGoalName('');
      setGoalTarget('');
      setError(null);
      triggerSuccess(`Goal "${res.data.goal.name}" created successfully!`);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create goal.');
    }
  };

  // 5. Handle Transfer to Goal
  const handleTransferToGoal = async (e) => {
    e.preventDefault();
    const amount = parseFloat(transferAmount);
    if (isNaN(amount) || amount <= 0) {
      setError('Please enter a valid transfer amount.');
      return;
    }

    try {
      const res = await api.post(`/wallet/goals/${selectedGoal.id}/transfer`, { amount });
      setWalletBalance(parseFloat(res.data.balance));
      setGoals(prev => prev.map(g => g.id === selectedGoal.id ? res.data.goal : g));
      await fetchTransactionsData();
      setShowTransferModal(false);
      setTransferAmount('');
      setSelectedGoal(null);
      setError(null);
      triggerSuccess(`Transferred $${amount.toFixed(2)} to Goal: "${res.data.goal.name}"!`);
    } catch (err) {
      setError(err.response?.data?.error || 'Transfer failed.');
    }
  };

  // 6. Handle Trigger Auto-Savings Plans Manually (simulated execution)
  const handleTriggerPlans = async () => {
    try {
      const res = await api.post('/wallet/savings-plans/trigger-all');
      setWalletBalance(parseFloat(res.data.balance));
      await fetchTransactionsData();
      if (res.data.transactions?.length > 0) {
        triggerSuccess(`Simulated Auto-Savings: Executed ${res.data.executed.length} plans!`);
      } else {
        triggerSuccess('Simulated Auto-Savings: No plans executed (insufficient balance or no plans).');
      }
      setError(null);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to run savings plan simulation.');
    }
  };

  // 7. Preview Statement Details
  const handlePreviewStatement = async (e) => {
    e.preventDefault();
    if (!stmtStartDate || !stmtEndDate) {
      setError('Please select a valid date range.');
      return;
    }
    setStmtLoading(true);
    setError(null);
    try {
      const res = await api.get('/wallet/transactions', {
        params: {
          limit: 1000,
          startDate: stmtStartDate,
          endDate: stmtEndDate,
          sort: 'oldest'
        }
      });
      const txs = res.data.transactions;
      setStmtPreviewData(txs);

      let totalDep = 0;
      let totalWith = 0;
      txs.forEach(tx => {
        const amt = parseFloat(tx.amount);
        if (tx.net_amount >= 0) {
          totalDep += amt;
        } else {
          totalWith += amt + parseFloat(tx.fee);
        }
      });

      const endBal = walletBalance;
      const startBal = endBal - totalDep + totalWith;

      setStmtSummary({
        startingBalance: startBal,
        totalDeposits: totalDep,
        totalWithdrawals: totalWith,
        endingBalance: endBal
      });
    } catch (err) {
      console.error(err);
      setError('Failed to generate statement preview.');
    } finally {
      setStmtLoading(false);
    }
  };

  // 8. Download Statement in Excel format
  const handleDownloadExcel = () => {
    if (stmtPreviewData.length === 0) return;
    
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Transaction ID,Date & Time,Type,Amount ($),Fee ($),Net Amount ($),Description\n";

    stmtPreviewData.forEach(tx => {
      const row = [
        tx.id,
        new Date(tx.created_at).toLocaleString().replace(/,/g, ' '),
        tx.type,
        tx.amount,
        tx.fee,
        tx.net_amount,
        tx.description ? tx.description.replace(/,/g, ' ') : ''
      ].join(",");
      csvContent += row + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `statement_${stmtStartDate}_to_${stmtEndDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 9. Download/Print PDF statement
  const handlePrintPDF = () => {
    if (stmtPreviewData.length === 0) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Pop-up blocked! Please allow pop-ups to print statements.');
      return;
    }

    const rowsHtml = stmtPreviewData.map(tx => `
      <tr>
        <td style="padding: 8px; border-bottom: 1px solid #ddd; font-size: 11px;">${tx.id}</td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd;">${new Date(tx.created_at).toLocaleString()}</td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd; text-transform: capitalize;">${tx.type}</td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">${formatVal(tx.amount)}</td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">${formatVal(tx.fee)}</td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right; font-weight: bold; color: ${tx.net_amount >= 0 ? '#10b981' : '#ef4444'}">
          ${tx.net_amount >= 0 ? '+' : '-'}${formatVal(Math.abs(tx.net_amount))}
        </td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd;">${tx.description || ''}</td>
      </tr>
    `).join('');

    printWindow.document.write(`
      <html>
        <head>
          <title>Au Emerald Account Statement</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #333; margin: 2rem; }
            .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #d4af37; padding-bottom: 1rem; margin-bottom: 2rem; }
            .summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1rem; background: #f9f9f9; padding: 1rem; border-radius: 8px; margin-bottom: 2rem; border: 1px solid #eee; }
            .summary-box { text-align: center; }
            .summary-label { font-size: 12px; color: #666; }
            .summary-val { font-size: 16px; font-weight: bold; margin-top: 4px; }
            table { width: 100%; border-collapse: collapse; margin-top: 1rem; }
            th { text-align: left; background: #f4f4f4; padding: 10px; font-size: 13px; border-bottom: 2px solid #ddd; }
          </style>
          <script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js"></script>
        </head>
        <body>
          <div id="statement-content">
            <div class="header">
              <div>
                <h1 style="margin: 0; color: #5a4d00; font-size: 24px;">AU EMERALD</h1>
                <p style="margin: 4px 0 0 0; color: #666; font-size: 12px;">Precious Metals Savings Statement</p>
              </div>
              <div style="text-align: right;">
                <p style="margin: 0; font-size: 13px; font-weight: bold;">Date Range: ${stmtStartDate} to ${stmtEndDate}</p>
                <p style="margin: 4px 0 0 0; font-size: 11px; color: #888;">Generated at: ${new Date().toLocaleString()}</p>
              </div>
            </div>

            <div class="summary">
              <div class="summary-box">
                <div class="summary-label">Starting Balance</div>
                <div class="summary-val">${formatVal(stmtSummary.startingBalance)}</div>
              </div>
              <div class="summary-box">
                <div class="summary-label">Total Deposits</div>
                <div class="summary-val" style="color: #10b981;">+${formatVal(stmtSummary.totalDeposits)}</div>
              </div>
              <div class="summary-box">
                <div class="summary-label">Total Withdrawals (+ Fees)</div>
                <div class="summary-val" style="color: #ef4444;">-${formatVal(stmtSummary.totalWithdrawals)}</div>
              </div>
              <div class="summary-box">
                <div class="summary-label">Ending Balance</div>
                <div class="summary-val">${formatVal(stmtSummary.endingBalance)}</div>
              </div>
            </div>

            <h2>Transaction Details</h2>
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Date & Time</th>
                  <th>Type</th>
                  <th style="text-align: right;">Amount</th>
                  <th style="text-align: right;">Fee</th>
                  <th style="text-align: right;">Net Amount</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                ${rowsHtml}
              </tbody>
            </table>
          </div>

          <script>
            window.onload = function() {
              const element = document.getElementById('statement-content');
              const opt = {
                margin: 10,
                filename: 'Au_Emerald_Account_Statement.pdf',
                image: { type: 'jpeg', quality: 0.98 },
                html2canvas: { scale: 2 },
                jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
              };
              html2pdf().from(element).set(opt).save().then(() => {
                setTimeout(() => {
                  window.close();
                }, 1500);
              });
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleExportWalletSummary = () => {
    generateReportPDF('wallet-summary', {
      balance: walletBalance,
      profile: profile,
      recentTransactions: transactions
    }, {
      fullName: profile?.full_name,
      email: profile?.email || '',
      country: profile?.country || 'United States',
      currencySymbol: currencySymbol
    });
  };

  const handleExportSavingsSummary = () => {
    generateReportPDF('savings-summary', {
      autoPlans: plans,
      goals: goals
    }, {
      fullName: profile?.full_name,
      email: profile?.email || '',
      country: profile?.country || 'United States',
      currencySymbol: currencySymbol
    });
  };

  const handleExportGoalsReport = () => {
    generateReportPDF('goal-savings', goals, {
      fullName: profile?.full_name,
      email: profile?.email || '',
      country: profile?.country || 'United States',
      currencySymbol: currencySymbol
    });
  };

  const handleExportAutoPlansReport = () => {
    generateReportPDF('auto-savings', plans, {
      fullName: profile?.full_name,
      email: profile?.email || '',
      country: profile?.country || 'United States',
      currencySymbol: currencySymbol
    });
  };

  return (
    <div className="home-dashboard animate-fade-in" style={{ maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
      <div className="dashboard-header" style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ color: 'var(--primary-gold)' }}>Welcome back, {profile?.full_name || 'Investor'}</h1>
          <p style={{ color: 'var(--text-muted)' }}>Here is your portfolio overview and wallet management.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button onClick={handleExportSavingsSummary} className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: 'auto' }}>
            <Download size={16} /> Export Portfolio Report
          </button>
          <button onClick={fetchDashboardData} className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: 'auto' }}>
            <RefreshCw size={16} /> Sync Wallet
          </button>
        </div>
      </div>

      {/* Floating Notifications */}
      {error && (
        <div style={{ padding: '1rem', background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', borderRadius: '4px', marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{error}</span>
          <button onClick={() => setError(null)} style={{ background: 'none', border: 'none', color: '#991b1b', cursor: 'pointer' }}><X size={16} /></button>
        </div>
      )}
      {success && (
        <div style={{ padding: '1rem', background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#166534', borderRadius: '4px', marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{success}</span>
          <button onClick={() => setSuccess(null)} style={{ background: 'none', border: 'none', color: '#166534', cursor: 'pointer' }}><X size={16} /></button>
        </div>
      )}

      {/* Active System Alerts Banners */}
      {alerts.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
          {alerts.map(alert => (
            <div 
              key={alert.id} 
              className="animate-fade-in"
              style={{ 
                padding: '1rem 1.25rem', 
                background: alert.category === 'security' ? 'rgba(239, 68, 68, 0.12)' : 'rgba(234, 222, 201, 0.12)', 
                borderLeft: alert.category === 'security' ? '4px solid #ef4444' : '4px solid var(--primary-gold)',
                borderRadius: '12px', 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center',
                boxShadow: '0 4px 15px rgba(0, 0, 0, 0.05)',
                borderTop: '1px solid var(--glass-border)',
                borderRight: '1px solid var(--glass-border)',
                borderBottom: '1px solid var(--glass-border)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <ShieldAlert size={20} color={alert.category === 'security' ? '#ef4444' : 'var(--primary-gold)'} />
                <div>
                  <div style={{ fontWeight: '700', fontSize: '0.9rem', color: 'var(--text-main)' }}>{alert.title}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>{alert.message}</div>
                </div>
              </div>
              <button 
                onClick={() => setAlerts(prev => prev.filter(a => a.id !== alert.id))} 
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', padding: 0 }}
                title="Dismiss"
              >
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="dashboard-grid">
        {/* Digital Wallet Card */}
        <div className="dashboard-card">
          <div className="card-header" style={{ borderBottom: '1px solid var(--glass-border)', paddingBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Wallet size={24} color="var(--primary-gold)" />
              <h3 style={{ margin: 0 }}>Digital Wallet</h3>
            </div>
            <button onClick={handleExportWalletSummary} className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', width: 'auto', height: '32px', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.8rem' }}>
              <Download size={14} /> PDF
            </button>
          </div>
          
          <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>Available Balance</p>
            <h1 style={{ margin: '0 0 1.5rem 0', color: 'var(--text-main)', fontSize: '2.5rem', fontWeight: '800' }}>
              {formatVal(walletBalance)}
            </h1>
            
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
              <button onClick={() => { setSelectedTaxRule(activeTaxRule); setShowDepositModal(true); }} className="btn btn-primary" style={{ padding: '0.5rem 1.5rem', fontSize: '0.9rem' }}>
                Deposit
              </button>
              <button onClick={() => { setSelectedTaxRule(activeTaxRule); setShowWithdrawModal(true); }} className="btn btn-outline" style={{ padding: '0.5rem 1.5rem', fontSize: '0.9rem' }}>
                Withdraw
              </button>
            </div>
          </div>
        </div>

        {/* ── Buy Gold & Silver Card ── */}
        <div className="dashboard-card">
          {/* Header — matches Digital Wallet style, no PDF button */}
          <div className="card-header" style={{ borderBottom: '1px solid var(--glass-border)', paddingBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Coins size={24} color="var(--primary-gold)" />
            <h3 style={{ margin: 0 }}>Buy Gold & Silver</h3>
          </div>

          {/* Body — centred label + Buy button */}
          <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
              Precious Metals
            </p>
            <h2 style={{ margin: '0 0 1.5rem 0', color: 'var(--text-main)', fontSize: '1.6rem', fontWeight: '800', letterSpacing: '-0.5px' }}>
              Gold & Silver Bullion
            </h2>

            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <Link
                to="/buy-metal"
                className="btn btn-primary"
                style={{ padding: '0.5rem 2.5rem', fontSize: '0.9rem', textDecoration: 'none' }}
              >
                Buy
              </Link>
            </div>
          </div>
        </div>


        {/* Loyalty Rewards Program (Module 3) */}

        <div 
          className="dashboard-card interactive-list-item" 
          onClick={() => setShowLoyaltyModal(true)} 
          style={{ cursor: 'pointer', transition: 'border-color 0.25s ease, background-color 0.25s ease' }}
        >
          <div className="card-header" style={{ borderBottom: '1px solid var(--glass-border)', paddingBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Award size={24} color="var(--primary-gold)" />
              <h3 style={{ margin: 0 }}>Loyalty Rewards</h3>
            </div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Click to view details</span>
          </div>
          
          <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
            {(() => {
              const tier = getLoyaltyTier(loyaltyPoints);
              return (
                <>
                  <div style={{ 
                    width: '64px', 
                    height: '64px', 
                    borderRadius: '50%', 
                    background: tier.color, 
                    margin: '0 auto 1rem', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    boxShadow: '0 4px 10px rgba(0,0,0,0.08)'
                  }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: '#3D352E' }}>
                      {tier.name}
                    </span>
                  </div>
                  <h2 style={{ margin: '0 0 0.5rem 0', color: 'var(--primary-gold)' }}>
                    {loyaltyPoints.toLocaleString()} pts
                  </h2>
                  {tier.next ? (
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>
                      {(tier.limit - loyaltyPoints).toLocaleString()} pts to {tier.next} Tier
                    </p>
                  ) : (
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>
                      Maximum Loyalty Tier Achieved!
                    </p>
                  )}
                </>
              );
            })()}
          </div>
        </div>

        {/* Goal-Based Savings */}
        <div className="dashboard-card span-2-desktop">
          <div className="card-header" style={{ borderBottom: '1px solid var(--glass-border)', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Target size={24} color="var(--primary-emerald)" />
              <h3 style={{ margin: 0 }}>Goal-Based Savings</h3>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button onClick={handleExportGoalsReport} className="btn btn-outline" style={{ padding: '0.25rem 0.75rem', width: 'auto', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <Download size={14} /> Export Goals
              </button>
              <button onClick={() => setShowNewGoalModal(true)} className="btn btn-primary" style={{ padding: '0.25rem 1rem', width: 'auto' }}>
                + Create Goal
              </button>
            </div>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {goals.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem 0' }}>No active savings goals. Create one to get started!</p>
            ) : (
              goals.map(goal => {
                const percent = Math.min(100, Math.max(0, (goal.saved_amount / goal.target_amount) * 100));
                return (
                  <div key={goal.id} className="plan-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '0.75rem', padding: '1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <h4 style={{ margin: 0, fontWeight: '700' }}>{goal.name}</h4>
                        <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                          Saved: <strong>{formatVal(goal.saved_amount)}</strong> of <strong>{formatVal(goal.target_amount)}</strong>
                        </p>
                      </div>
                      <button 
                        onClick={() => { setSelectedGoal(goal); setShowTransferModal(true); }}
                        className="btn btn-outline" 
                        style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem', width: 'auto' }}
                        disabled={walletBalance <= 0}
                      >
                        Transfer Funds
                      </button>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <div className="progress-bar-bg" style={{ flex: 1, height: '8px', background: 'rgba(0,0,0,0.1)', borderRadius: '4px', overflow: 'hidden' }}>
                        <div className="progress-bar-fill" style={{ width: `${percent}%`, height: '100%', background: 'linear-gradient(90deg, var(--primary-gold), var(--primary-emerald))', transition: 'width 0.5s ease-in-out' }}></div>
                      </div>
                      <span style={{ fontSize: '0.85rem', fontWeight: 'bold', minWidth: '40px', textAlign: 'right' }}>{percent.toFixed(0)}%</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Automated Savings Plan */}
        <div className="dashboard-card" style={{ gridColumn: '1 / -1' }}>
          <div className="card-header" style={{ borderBottom: '1px solid var(--glass-border)', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Calendar size={24} color="var(--primary-emerald)" />
              <h3 style={{ margin: 0 }}>Automated Savings Plans</h3>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button onClick={handleExportAutoPlansReport} className="btn btn-outline" style={{ padding: '0.25rem 0.75rem', width: 'auto', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <Download size={14} /> Export Plans
              </button>
              <button onClick={handleTriggerPlans} className="btn btn-outline" style={{ padding: '0.25rem 1rem', width: 'auto', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <RefreshCw size={14} /> Run Auto-Savings
              </button>
              <button onClick={() => setShowNewPlanModal(true)} className="btn btn-primary" style={{ padding: '0.25rem 1rem', width: 'auto' }}>
                + New Plan
              </button>
            </div>
          </div>
          
          <div className="plans-list" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {plans.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem 0' }}>No active automated savings plans. Set up a schedule above!</p>
            ) : (
              plans.map(plan => (
                <div key={plan.id} className="plan-item interactive-list-item" style={{ padding: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#fef9c3', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Coins color="#ca8a04" />
                    </div>
                    <div>
                      <h4 style={{ margin: 0, textTransform: 'capitalize' }}>{plan.frequency} Savings Accumulation</h4>
                      <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                        {formatVal(plan.amount)} / {plan.frequency}
                      </p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <span style={{ padding: '0.25rem 0.75rem', background: '#dcfce7', color: '#166534', borderRadius: '999px', fontSize: '0.8rem', fontWeight: '600', display: 'inline-flex', alignItems: 'center' }}>
                      {plan.active && <span className="status-dot-active"></span>}
                      {plan.active ? 'ACTIVE' : 'INACTIVE'}
                    </span>
                    <ChevronRight color="#ccc" />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Transaction History */}
        <div className="dashboard-card" style={{ gridColumn: '1 / -1' }}>
          <div className="card-header" style={{ borderBottom: '1px solid var(--glass-border)', paddingBottom: '1rem', marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <TrendingUp size={24} color="var(--primary-gold)" />
              <h3 style={{ margin: 0 }}>Recent Wallet Activity</h3>
            </div>
            <Link to="/ledger" className="btn btn-outline" style={{ padding: '0.5rem 1rem', width: 'auto', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.25rem', minHeight: '44px' }}>
              View Statements & Ledger
            </Link>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {transactions.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem 0' }}>No wallet transactions found.</p>
            ) : (
              transactions.slice(0, 5).map(tx => (
                <div key={tx.id} className="plan-item interactive-list-item" style={{ padding: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ 
                      width: '40px', 
                      height: '40px', 
                      borderRadius: '50%', 
                      background: tx.net_amount >= 0 ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center' 
                    }}>
                      {tx.net_amount >= 0 ? <ArrowUpRight color="#10b981" /> : <ArrowDownRight color="#ef4444" />}
                    </div>
                    <div>
                      <h4 style={{ margin: 0, textTransform: 'capitalize' }}>{tx.description || tx.type}</h4>
                      <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                        {new Date(tx.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ 
                      fontSize: '1.1rem', 
                      fontWeight: 'bold', 
                      color: tx.net_amount >= 0 ? '#10b981' : '#ef4444' 
                    }}>
                      {tx.net_amount >= 0 ? '+' : '-'}{formatVal(Math.abs(tx.net_amount))}
                    </span>
                    {tx.fee > 0 && (
                      <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                        Fee: {formatVal(tx.fee)}
                      </p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* --- POPUP MODALS --- */}
      
      {/* 1. Deposit Modal */}
      {showDepositModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(61, 53, 46, 0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="dashboard-card animate-fade-in" style={{ maxWidth: '400px', width: '90%', padding: '2rem' }}>
            <h3 style={{ marginTop: 0, marginBottom: '1.5rem' }}>Deposit Funds</h3>
            <form onSubmit={handleDeposit}>
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>Country / Region for Tax</label>
                <select 
                  className="currency-select"
                  style={{ width: '100%', background: 'var(--bg-dark)', height: '40px' }}
                  value={selectedTaxRule ? selectedTaxRule.country_code : ''}
                  onChange={(e) => {
                    updateSelectedTaxRule(e.target.value, selectedAssetType);
                  }}
                >
                  <option value="">No Country (0% Tax)</option>
                  {ALL_COUNTRIES.map(country => {
                    const dbRule = taxRulesList.find(r => r.country_code === country.code);
                    const rule = dbRule || getStandardTaxRule(country.code, country.name, selectedAssetType);
                    return (
                      <option key={country.code} value={country.code}>
                        {country.name} ({rule.tax_name}: {rule.tax_percentage}%)
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>Precious Metal Purchase Target</label>
                <div style={{ display: 'flex', gap: '1.5rem', marginTop: '0.25rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.9rem' }}>
                    <input 
                      type="radio" 
                      name="depositAssetType"
                      value="gold"
                      checked={selectedAssetType === 'gold'}
                      onChange={(e) => {
                        setSelectedAssetType('gold');
                        updateSelectedTaxRule(selectedTaxRule?.country_code, 'gold');
                      }}
                      style={{ cursor: 'pointer' }}
                    />
                    Gold (XAU - VAT Exempt in UK/EU)
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.9rem' }}>
                    <input 
                      type="radio" 
                      name="depositAssetType"
                      value="silver"
                      checked={selectedAssetType === 'silver'}
                      onChange={(e) => {
                        setSelectedAssetType('silver');
                        updateSelectedTaxRule(selectedTaxRule?.country_code, 'silver');
                      }}
                      style={{ cursor: 'pointer' }}
                    />
                    Silver (XAG - Standard VAT)
                  </label>
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>Amount to Deposit ({currencySymbol})</label>
                <input 
                  type="number" 
                  step="0.01" 
                  className="form-control" 
                  value={depositAmount} 
                  onChange={(e) => setDepositAmount(e.target.value)} 
                  placeholder="0.00" 
                  required 
                />
              </div>



              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                <input 
                  type="checkbox" 
                  id="showTaxBreakdownDep" 
                  checked={showTaxBreakdown} 
                  onChange={(e) => setShowTaxBreakdown(e.target.checked)} 
                  style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                />
                <label htmlFor="showTaxBreakdownDep" style={{ fontSize: '0.85rem', fontWeight: '500', cursor: 'pointer', color: 'var(--text-main)' }}>
                  Show Tax & Regulatory Breakdown
                </label>
              </div>

              {parseFloat(depositAmount) > 0 && (() => {
                const taxRate = selectedTaxRule ? parseFloat(selectedTaxRule.tax_percentage) : 0;
                const taxName = selectedTaxRule ? selectedTaxRule.tax_name : 'Tax';
                const taxAmount = parseFloat(depositAmount) * (taxRate / 100);
                const finalPayable = parseFloat(depositAmount) + taxAmount;
                return (
                  <div style={{ padding: '1rem', background: 'rgba(0,0,0,0.03)', borderRadius: '4px', marginBottom: '1.5rem', fontSize: '0.85rem', border: '1px solid var(--glass-border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                      <span>Current Wallet Balance:</span>
                      <span>{formatVal(walletBalance)}</span>
                    </div>
                    {showTaxBreakdown ? (
                      <>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                          <span>Amount to Deposit:</span>
                          <span style={{ color: '#10b981', fontWeight: 'bold' }}>+{formatVal(depositAmount)}</span>
                        </div>
                        {taxAmount > 0 && (
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                            <span>{taxName} ({taxRate}%):</span>
                            <span style={{ color: 'var(--primary-gold)' }}>+{formatVal(taxAmount)}</span>
                          </div>
                        )}
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem', fontWeight: 'bold' }}>
                          <span>Total Payable Amount:</span>
                          <span>{formatVal(finalPayable)}</span>
                        </div>
                      </>
                    ) : (
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem', fontWeight: 'bold' }}>
                        <span>Total Payable Amount:</span>
                        <span>{formatVal(finalPayable)}</span>
                      </div>
                    )}
                    <div style={{ borderTop: '1px solid var(--glass-border)', marginTop: '0.5rem', paddingTop: '0.5rem', display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                      <span>Expected New Balance:</span>
                      <span>{formatVal(walletBalance + parseFloat(depositAmount))}</span>
                    </div>
                  </div>
                );
              })()}

              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-outline" onClick={() => { setShowDepositModal(false); setDepositAmount(''); }} style={{ width: 'auto' }}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ width: 'auto' }}>
                  Confirm Deposit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Withdraw Modal */}
      {showWithdrawModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(61, 53, 46, 0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="dashboard-card animate-fade-in" style={{ maxWidth: '400px', width: '90%', padding: '2rem' }}>
            <h3 style={{ marginTop: 0, marginBottom: '1.5rem' }}>Withdraw Funds</h3>
            <form onSubmit={handleWithdraw}>
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>Country / Region for Tax</label>
                <select 
                  className="currency-select"
                  style={{ width: '100%', background: 'var(--bg-dark)', height: '40px' }}
                  value={selectedTaxRule ? selectedTaxRule.country_code : ''}
                  onChange={(e) => {
                    updateSelectedTaxRule(e.target.value, selectedAssetType);
                  }}
                >
                  <option value="">No Country (0% Tax)</option>
                  {ALL_COUNTRIES.map(country => {
                    const dbRule = taxRulesList.find(r => r.country_code === country.code);
                    const rule = dbRule || getStandardTaxRule(country.code, country.name, selectedAssetType);
                    return (
                      <option key={country.code} value={country.code}>
                        {country.name} ({rule.tax_name}: {rule.tax_percentage}%)
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>Precious Metal Withdrawal Target</label>
                <div style={{ display: 'flex', gap: '1.5rem', marginTop: '0.25rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.9rem' }}>
                    <input 
                      type="radio" 
                      name="withdrawAssetType"
                      value="gold"
                      checked={selectedAssetType === 'gold'}
                      onChange={(e) => {
                        setSelectedAssetType('gold');
                        updateSelectedTaxRule(selectedTaxRule?.country_code, 'gold');
                      }}
                      style={{ cursor: 'pointer' }}
                    />
                    Gold (XAU - VAT Exempt in UK/EU)
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.9rem' }}>
                    <input 
                      type="radio" 
                      name="withdrawAssetType"
                      value="silver"
                      checked={selectedAssetType === 'silver'}
                      onChange={(e) => {
                        setSelectedAssetType('silver');
                        updateSelectedTaxRule(selectedTaxRule?.country_code, 'silver');
                      }}
                      style={{ cursor: 'pointer' }}
                    />
                    Silver (XAG - Standard VAT)
                  </label>
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>Amount to Withdraw ({currencySymbol})</label>
                <input 
                  type="number" 
                  step="0.01" 
                  className="form-control" 
                  value={withdrawAmount} 
                  onChange={(e) => setWithdrawAmount(e.target.value)} 
                  placeholder="0.00" 
                  required 
                />
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                  * A standard service charge of 1.5% applies to all withdrawals.
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                <input 
                  type="checkbox" 
                  id="showTaxBreakdownWith" 
                  checked={showTaxBreakdown} 
                  onChange={(e) => setShowTaxBreakdown(e.target.checked)} 
                  style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                />
                <label htmlFor="showTaxBreakdownWith" style={{ fontSize: '0.85rem', fontWeight: '500', cursor: 'pointer', color: 'var(--text-main)' }}>
                  Show Tax & Regulatory Breakdown
                </label>
              </div>

              {parseFloat(withdrawAmount) > 0 && (() => {
                const taxRate = selectedTaxRule ? parseFloat(selectedTaxRule.tax_percentage) : 0;
                const taxName = selectedTaxRule ? selectedTaxRule.tax_name : 'Tax';
                const serviceFee = parseFloat(withdrawAmount) * 0.015;
                const taxAmount = parseFloat(withdrawAmount) * (taxRate / 100);
                const finalAmountReceived = parseFloat(withdrawAmount) - serviceFee - taxAmount;
                return (
                  <div style={{ padding: '1rem', background: 'rgba(0,0,0,0.03)', borderRadius: '4px', marginBottom: '1.5rem', fontSize: '0.85rem', border: '1px solid var(--glass-border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                      <span>Current Wallet Balance:</span>
                      <span>{formatVal(walletBalance)}</span>
                    </div>
                    {showTaxBreakdown ? (
                      <>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                          <span>Requested Amount:</span>
                          <span style={{ color: '#ef4444', fontWeight: 'bold' }}>-{formatVal(withdrawAmount)}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                          <span>Service Fee (1.5% Policy):</span>
                          <span>-{formatVal(serviceFee)}</span>
                        </div>
                        {taxAmount > 0 && (
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                            <span>{taxName} ({taxRate}%):</span>
                            <span>-{formatVal(taxAmount)}</span>
                          </div>
                        )}
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem', color: '#10b981', fontWeight: '600' }}>
                          <span>Net Amount Received:</span>
                          <span>{formatVal(finalAmountReceived)}</span>
                        </div>
                      </>
                    ) : (
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem', color: '#10b981', fontWeight: '600' }}>
                        <span>Net Amount Received:</span>
                        <span>{formatVal(finalAmountReceived)}</span>
                      </div>
                    )}
                    <div style={{ borderTop: '1px solid var(--glass-border)', marginTop: '0.5rem', paddingTop: '0.5rem', display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                      <span>Expected New Balance:</span>
                      <span style={{ color: walletBalance - parseFloat(withdrawAmount) < 0 ? '#ef4444' : 'inherit' }}>
                        {formatVal(walletBalance - parseFloat(withdrawAmount))}
                      </span>
                    </div>
                    {walletBalance - parseFloat(withdrawAmount) < 0 && (
                      <div style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: '0.5rem', fontWeight: 'bold' }}>
                        ⚠️ Insufficient wallet balance for this withdrawal!
                      </div>
                    )}
                  </div>
                );
              })()}

              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-outline" onClick={() => { setShowWithdrawModal(false); setWithdrawAmount(''); }} style={{ width: 'auto' }}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ width: 'auto' }} disabled={walletBalance - parseFloat(withdrawAmount) < 0}>
                  Confirm Withdrawal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. New Plan Modal */}
      {showNewPlanModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(61, 53, 46, 0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="dashboard-card animate-fade-in" style={{ maxWidth: '400px', width: '90%', padding: '2rem' }}>
            <h3 style={{ marginTop: 0, marginBottom: '1.5rem' }}>Automated Savings Plan</h3>
            <form onSubmit={handleCreatePlan}>
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>Transfer Amount ({currencySymbol})</label>
                <input 
                  type="number" 
                  step="0.01" 
                  className="form-control" 
                  value={planAmount} 
                  onChange={(e) => setPlanAmount(e.target.value)} 
                  placeholder="0.00" 
                  required 
                />
              </div>
              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>Frequency</label>
                <select className="form-control" value={planFrequency} onChange={(e) => setPlanFrequency(e.target.value)}>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-outline" onClick={() => { setShowNewPlanModal(false); setPlanAmount(''); }} style={{ width: 'auto' }}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ width: 'auto' }}>
                  Activate Plan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. New Goal Modal */}
      {showNewGoalModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(61, 53, 46, 0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="dashboard-card animate-fade-in" style={{ maxWidth: '400px', width: '90%', padding: '2rem' }}>
            <h3 style={{ marginTop: 0, marginBottom: '1.5rem' }}>Create Savings Goal</h3>
            <form onSubmit={handleCreateGoal}>
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>Goal Name</label>
                <input 
                  type="text" 
                  className="form-control" 
                  value={goalName} 
                  onChange={(e) => setGoalName(e.target.value)} 
                  placeholder="e.g. Down Payment, Future Stack" 
                  required 
                />
              </div>
              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>Target Amount ({currencySymbol})</label>
                <input 
                  type="number" 
                  step="0.01" 
                  className="form-control" 
                  value={goalTarget} 
                  onChange={(e) => setGoalTarget(e.target.value)} 
                  placeholder="0.00" 
                  required 
                />
              </div>
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-outline" onClick={() => { setShowNewGoalModal(false); setGoalName(''); setGoalTarget(''); }} style={{ width: 'auto' }}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ width: 'auto' }}>
                  Create Goal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Transfer Funds to Goal Modal */}
      {showTransferModal && selectedGoal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(61, 53, 46, 0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="dashboard-card animate-fade-in" style={{ maxWidth: '400px', width: '90%', padding: '2rem' }}>
            <h3 style={{ marginTop: 0, marginBottom: '0.5rem' }}>Transfer to "{selectedGoal.name}"</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
              Select an amount to transfer from your Wallet (Balance: {formatVal(walletBalance)}) to this savings goal.
            </p>
            <form onSubmit={handleTransferToGoal}>
              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>Amount to Transfer ({currencySymbol})</label>
                <input 
                  type="number" 
                  step="0.01" 
                  className="form-control" 
                  value={transferAmount} 
                  onChange={(e) => setTransferAmount(e.target.value)} 
                  placeholder="0.00" 
                  max={walletBalance} 
                  required 
                />
              </div>
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-outline" onClick={() => { setShowTransferModal(false); setTransferAmount(''); setSelectedGoal(null); }} style={{ width: 'auto' }}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ width: 'auto' }}>
                  Transfer Funds
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. Loyalty Rewards Details Modal */}
      {showLoyaltyModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(61, 53, 46, 0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="dashboard-card animate-fade-in" style={{ maxWidth: '500px', width: '95%', padding: '2rem' }}>
            <h3 style={{ marginTop: 0, marginBottom: '0.5rem', color: 'var(--primary-gold)' }}>Loyalty Rewards Club</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
              Earn points with every gold or silver transaction. Your rewards, bonuses, and multiplier unlock automatically as you transition tiers.
            </p>

            <div style={{ background: 'var(--bg-dark)', padding: '1rem', borderRadius: '12px', border: '1px solid transparent', marginBottom: '1.5rem', textAlign: 'center' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Your Current Balance</span>
              <h2 style={{ margin: '0.25rem 0 0.5rem 0', color: 'var(--text-main)' }}>{loyaltyPoints.toLocaleString()} pts</h2>
              {(() => {
                const tier = getLoyaltyTier(loyaltyPoints);
                return (
                  <>
                    <span style={{ display: 'inline-block', padding: '0.25rem 1rem', background: tier.color, color: '#3D352E', borderRadius: '20px', fontWeight: 'bold', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
                      {tier.name} MEMBER
                    </span>
                    {tier.next && (
                      <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        You need <strong>{(tier.limit - loyaltyPoints).toLocaleString()}</strong> points to unlock the <strong>{tier.next}</strong> tier.
                      </p>
                    )}
                  </>
                );
              })()}
            </div>

            <h4 style={{ marginBottom: '0.75rem' }}>Explore Tier Benefits</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '200px', overflowY: 'auto', paddingRight: '0.5rem', marginBottom: '1.5rem' }}>
              {/* Bronze */}
              <div style={{ padding: '0.75rem 1rem', borderRadius: '12px', border: '1px solid transparent', background: loyaltyPoints < 1000 ? 'rgba(205, 127, 50, 0.05)' : 'transparent', opacity: loyaltyPoints >= 1000 ? 0.6 : 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h5 style={{ margin: 0, color: '#CD7F32' }}>BRONZE (0 - 999 pts)</h5>
                  <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.75rem', color: 'var(--text-muted)' }}>1x rewards multiplier, basic support.</p>
                </div>
                {loyaltyPoints < 1000 && <span style={{ fontSize: '0.75rem', color: '#CD7F32', fontWeight: 'bold' }}>Current</span>}
              </div>

              {/* Ruby */}
              <div style={{ padding: '0.75rem 1rem', borderRadius: '12px', border: '1px solid transparent', background: (loyaltyPoints >= 1000 && loyaltyPoints < 2500) ? 'rgba(224, 17, 95, 0.05)' : 'transparent', opacity: (loyaltyPoints < 1000 || loyaltyPoints >= 2500) ? 0.6 : 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h5 style={{ margin: 0, color: '#E0115F' }}>RUBY (1,000 - 2,499 pts)</h5>
                  <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.75rem', color: 'var(--text-muted)' }}>1.25x rewards multiplier, 0.1% deposit bonus, email support.</p>
                </div>
                {loyaltyPoints >= 1000 && loyaltyPoints < 2500 && <span style={{ fontSize: '0.75rem', color: '#E0115F', fontWeight: 'bold' }}>Current</span>}
              </div>

              {/* Diamond */}
              <div style={{ padding: '0.75rem 1rem', borderRadius: '12px', border: '1px solid transparent', background: (loyaltyPoints >= 2500 && loyaltyPoints < 5000) ? 'rgba(185, 242, 255, 0.15)' : 'transparent', opacity: (loyaltyPoints < 2500 || loyaltyPoints >= 5000) ? 0.6 : 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h5 style={{ margin: 0, color: '#B9F2FF', textShadow: '0 1px 1px rgba(0,0,0,0.15)' }}>DIAMOND (2,500 - 4,999 pts)</h5>
                  <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.75rem', color: 'var(--text-muted)' }}>1.5x rewards multiplier, 0.25% deposit bonus, waived withdrawal fee.</p>
                </div>
                {loyaltyPoints >= 2500 && loyaltyPoints < 5000 && <span style={{ fontSize: '0.75rem', color: '#1E3A8A', fontWeight: 'bold' }}>Current</span>}
              </div>

              {/* Platinum */}
              <div style={{ padding: '0.75rem 1rem', borderRadius: '12px', border: '1px solid transparent', background: loyaltyPoints >= 5000 ? 'rgba(229, 228, 226, 0.15)' : 'transparent', opacity: loyaltyPoints < 5000 ? 0.6 : 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h5 style={{ margin: 0, color: '#9E9E9E' }}>PLATINUM (5,000+ pts)</h5>
                  <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.75rem', color: 'var(--text-muted)' }}>2.0x rewards multiplier, VIP support, 0.5% deposit bonus, zero fees.</p>
                </div>
                {loyaltyPoints >= 5000 && <span style={{ fontSize: '0.75rem', color: '#1E293B', fontWeight: 'bold' }}>Current</span>}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-primary" onClick={() => setShowLoyaltyModal(false)} style={{ width: 'auto', padding: '0.5rem 2rem' }}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Home;
