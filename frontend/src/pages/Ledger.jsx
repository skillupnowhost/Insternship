import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { TrendingUp, ArrowUpRight, ArrowDownRight, Search, Download, ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import api from '../utils/api';
import { generateReportPDF } from '../utils/reportService';

const Ledger = ({ auditOnly = false }) => {
  const { user, profile, formatVal, currencySymbol, currency, convertVal } = useAuth();
  const [walletBalance, setWalletBalance] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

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

  const fetchWalletBalance = async () => {
    try {
      const balanceRes = await api.get('/wallet/balance');
      setWalletBalance(parseFloat(balanceRes.data.balance));
    } catch (err) {
      console.error('Error fetching wallet balance:', err);
    }
  };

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

  useEffect(() => {
    fetchWalletBalance();
    fetchTransactionsData().finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchTransactionsData();
  }, [txPage, txTypeFilter, txStartDate, txEndDate, txSearch, txSort, activeTxTab]);

  useEffect(() => {
    setTxPage(1);
    setTxSearch('');
    setTxStartDate('');
    setTxEndDate('');
    setTxTypeFilter('all');
    setTxSort('newest');
  }, [activeTxTab]);

  const triggerSuccess = (msg) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(null), 4000);
  };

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

  const handleExportPDF = () => {
    if (stmtPreviewData.length === 0) return;
    let reportType = 'transaction-history';
    if (activeTxTab === 'deposits') {
      reportType = 'deposit-history';
    } else if (activeTxTab === 'withdrawals') {
      reportType = 'withdrawal-history';
    }

    generateReportPDF(reportType, stmtPreviewData, {
      fullName: profile?.full_name,
      email: user?.email || profile?.email || '',
      country: profile?.country || 'United States',
      currencySymbol: currencySymbol
    });
  };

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

  return (
    <div className="home-dashboard animate-fade-in" style={{ maxWidth: '1200px', margin: '0 auto', width: '100%', textAlign: 'left' }}>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2.5rem', marginBottom: '1rem', background: 'linear-gradient(90deg, var(--primary-gold), var(--primary-emerald))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          Statements & Ledger
        </h1>
        <p style={{ color: 'var(--text-muted)' }}>
          Manage your transaction logs, audit history, and generate customized account statements.
        </p>
      </div>

      {error && <div className="alert-message alert-error" style={{ marginBottom: '1.5rem' }}>{error}</div>}
      {success && <div className="alert-message alert-success" style={{ marginBottom: '1.5rem' }}>{success}</div>}

      <div className="dashboard-card">
        <div className="card-header" style={{ borderBottom: '1px solid var(--glass-border)', paddingBottom: '1rem', marginBottom: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <TrendingUp size={24} color="var(--primary-gold)" />
            <h3 style={{ margin: 0 }}>Wallet Activity & Ledger</h3>
          </div>
          
          {/* Tabs */}
          {!auditOnly && <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', width: '100%' }}>
            <button 
              onClick={() => setActiveTxTab('unified')} 
              className={`btn ${activeTxTab === 'unified' ? 'btn-primary' : 'btn-outline'}`} 
              style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', width: 'auto', flex: '1 1 120px', minHeight: '44px' }}
            >
              Unified History
            </button>
            <button 
              onClick={() => setActiveTxTab('deposits')} 
              className={`btn ${activeTxTab === 'deposits' ? 'btn-primary' : 'btn-outline'}`} 
              style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', width: 'auto', flex: '1 1 120px', minHeight: '44px' }}
            >
              Deposits
            </button>
            <button 
              onClick={() => setActiveTxTab('withdrawals')} 
              className={`btn ${activeTxTab === 'withdrawals' ? 'btn-primary' : 'btn-outline'}`} 
              style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', width: 'auto', flex: '1 1 120px', minHeight: '44px' }}
            >
              Withdrawals
            </button>
            <button 
              onClick={() => setActiveTxTab('statement')} 
              className={`btn ${activeTxTab === 'statement' ? 'btn-primary' : 'btn-outline'}`} 
              style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', width: 'auto', flex: '1 1 120px', minHeight: '44px' }}
            >
              Account Statements
            </button>
          </div>}
        </div>

        {activeTxTab === 'statement' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <form onSubmit={handlePreviewStatement} style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'flex-end', background: 'rgba(0,0,0,0.02)', padding: '1rem', borderRadius: '8px' }}>
              <div style={{ flex: '1 1 200px' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: '600', marginBottom: '0.25rem', display: 'block' }}>Start Date</label>
                <input type="date" className="form-control" value={stmtStartDate} onChange={e => setStmtStartDate(e.target.value)} required />
              </div>
              <div style={{ flex: '1 1 200px' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: '600', marginBottom: '0.25rem', display: 'block' }}>End Date</label>
                <input type="date" className="form-control" value={stmtEndDate} onChange={e => setStmtEndDate(e.target.value)} required />
              </div>
              <button type="submit" className="btn btn-primary" style={{ flex: '0 0 auto', width: 'auto', minHeight: '44px' }} disabled={stmtLoading}>
                {stmtLoading ? 'Generating...' : 'Preview Statement'}
              </button>
            </form>

            {stmtPreviewData.length > 0 ? (
              <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {/* Account Summary */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', background: 'rgba(212, 175, 55, 0.05)', padding: '1.5rem', borderRadius: '12px', border: '1px solid rgba(212, 175, 55, 0.2)' }}>
                  <div style={{ textAlign: 'center' }}>
                    <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.85rem' }}>Starting Balance</p>
                    <h4 style={{ margin: '0.25rem 0 0 0', fontSize: '1.25rem' }}>{formatVal(stmtSummary.startingBalance)}</h4>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.85rem' }}>Total Deposits</p>
                    <h4 style={{ margin: '0.25rem 0 0 0', fontSize: '1.25rem', color: '#10b981' }}>+{formatVal(stmtSummary.totalDeposits)}</h4>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.85rem' }}>Total Withdrawals (+ Fees)</p>
                    <h4 style={{ margin: '0.25rem 0 0 0', fontSize: '1.25rem', color: '#ef4444' }}>-{formatVal(stmtSummary.totalWithdrawals)}</h4>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.85rem' }}>Ending Balance</p>
                    <h4 style={{ margin: '0.25rem 0 0 0', fontSize: '1.25rem', color: 'var(--primary-emerald)', fontWeight: 'bold' }}>{formatVal(stmtSummary.endingBalance)}</h4>
                  </div>
                </div>

                {/* Export Options */}
                <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                  <button onClick={handleDownloadExcel} className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: 'auto', minHeight: '44px' }}>
                    <Download size={16} /> Export Excel (CSV)
                  </button>
                  <button onClick={handleExportPDF} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: 'auto', minHeight: '44px' }}>
                    <Download size={16} /> Export PDF
                  </button>
                </div>

                {/* Preview Rows */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {stmtPreviewData.map(tx => (
                    <div key={tx.id} className="plan-item" style={{ padding: '1rem' }}>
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
                          <p style={{ margin: '0.25rem 0 0 0', color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                            ID: {tx.id} | {new Date(tx.created_at).toLocaleString()}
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
                  ))}
                </div>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--text-muted)' }}>
                <Calendar size={48} style={{ margin: '0 auto 1rem', strokeWidth: '1.5', opacity: '0.5' }} />
                <p>Choose a date range and click "Preview Statement" to review details.</p>
              </div>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* Filters Toolbar */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', background: 'rgba(0,0,0,0.02)', padding: '1rem', borderRadius: '8px' }}>
              <div className="form-group">
                <label style={{ fontSize: '0.85rem', fontWeight: '600' }}>Search ID</label>
                <div style={{ display: 'flex', alignItems: 'center', position: 'relative' }}>
                  <Search size={16} style={{ position: 'absolute', left: '10px', color: 'var(--text-muted)' }} />
                  <input 
                    type="text" 
                    className="form-control" 
                    style={{ paddingLeft: '2.2rem' }} 
                    value={txSearch} 
                    onChange={e => setTxSearch(e.target.value)} 
                    placeholder="Enter Transaction ID"
                  />
                </div>
              </div>
              {activeTxTab === 'unified' && (
                <div className="form-group">
                  <label style={{ fontSize: '0.85rem', fontWeight: '600' }}>Type</label>
                  <select className="form-control" value={txTypeFilter} onChange={e => setTxTypeFilter(e.target.value)}>
                    <option value="all">All Types</option>
                    <option value="deposit">Deposit</option>
                    <option value="withdrawal">Withdrawal</option>
                    <option value="auto_savings">Auto savings</option>
                    <option value="goal_deposit">Goal deposit</option>
                    <option value="gold_purchase">Gold purchase</option>
                    <option value="silver_purchase">Silver purchase</option>
                    <option value="gold_sale">Gold sale</option>
                    <option value="silver_sale">Silver sale</option>
                    <option value="transfer">Transfer</option>
                  </select>
                </div>
              )}
              <div className="form-group">
                <label style={{ fontSize: '0.85rem', fontWeight: '600' }}>Start Date</label>
                <input type="date" className="form-control" value={txStartDate} onChange={e => setTxStartDate(e.target.value)} />
              </div>
              <div className="form-group">
                <label style={{ fontSize: '0.85rem', fontWeight: '600' }}>End Date</label>
                <input type="date" className="form-control" value={txEndDate} onChange={e => setTxEndDate(e.target.value)} />
              </div>
              <div className="form-group">
                <label style={{ fontSize: '0.85rem', fontWeight: '600' }}>Sort By</label>
                <select className="form-control" value={txSort} onChange={e => setTxSort(e.target.value)}>
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="highest">Highest Amount</option>
                  <option value="lowest">Lowest Amount</option>
                </select>
              </div>
            </div>

            {(txSearch || txTypeFilter !== 'all' || txStartDate || txEndDate) && (
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button 
                  onClick={() => {
                    setTxSearch('');
                    setTxTypeFilter('all');
                    setTxStartDate('');
                    setTxEndDate('');
                    setTxSort('newest');
                  }} 
                  className="btn btn-outline" 
                  style={{ width: 'auto', padding: '0.25rem 1rem', fontSize: '0.85rem', minHeight: '44px' }}
                >
                  Clear Filters
                </button>
              </div>
            )}

            {/* Transactions List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {transactions.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem 0' }}>No wallet transactions found.</p>
              ) : (
                transactions.map(tx => (
                  <div key={tx.id} className="plan-item" style={{ padding: '1rem' }}>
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
                        <p style={{ margin: '0.25rem 0 0 0', color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                          ID: {tx.id} | {new Date(tx.created_at).toLocaleString()}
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

            {/* Pagination Controls */}
            {txTotalCount > txLimit && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem', marginTop: '1rem' }}>
                <button 
                  onClick={() => setTxPage(prev => Math.max(1, prev - 1))} 
                  disabled={txPage === 1} 
                  className="btn btn-outline" 
                  style={{ width: 'auto', padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.25rem', minHeight: '44px' }}
                >
                  <ChevronLeft size={16} /> Prev
                </button>
                <span style={{ fontSize: '0.9rem', fontWeight: '600' }}>
                  Page {txPage} of {Math.ceil(txTotalCount / txLimit)}
                </span>
                <button 
                  onClick={() => setTxPage(prev => Math.min(Math.ceil(txTotalCount / txLimit), prev + 1))} 
                  disabled={txPage === Math.ceil(txTotalCount / txLimit)} 
                  className="btn btn-outline" 
                  style={{ width: 'auto', padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.25rem', minHeight: '44px' }}
                >
                  Next <ChevronRight size={16} />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Ledger;
