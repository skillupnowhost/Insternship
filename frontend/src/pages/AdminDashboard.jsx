import React, { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabaseClient';
import api from '../utils/api';
import { jsPDF } from 'jspdf';
import { generateReportPDF } from '../utils/reportService';
import { 
  Shield, 
  Users, 
  Wallet, 
  Search, 
  FileText, 
  CheckCircle, 
  XCircle, 
  Trash2, 
  TrendingUp, 
  BarChart3, 
  Menu, 
  X, 
  Activity, 
  Calendar, 
  DollarSign,
  Info,
  Loader2,
  FileSpreadsheet,
  Megaphone,
  History
} from 'lucide-react';
import AdminAnnouncements from './AdminAnnouncements';
import NotificationHistory from './NotificationHistory';

const AdminDashboard = () => {
  const { session, isAdmin, signOut, formatVal } = useAuth();
  
  const location = useLocation();
  
  // Navigation & Drawer
  const [activeTab, setActiveTab] = useState('overview'); // overview, users, kyc, plans, reports, communications, audit
  const [showDrawer, setShowDrawer] = useState(false);

  useEffect(() => {
    const tab = new URLSearchParams(location.search).get('tab');
    if (tab) {
      setActiveTab(tab);
    }
  }, [location.search]);

  // States
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalVerified: 0,
    totalActive: 0,
    totalWalletBalance: 0,
    totalDeposits: 0,
    totalWithdrawals: 0,
    totalSavingsPlans: 0,
    totalTransactions: 0,
    recentActivities: []
  });

  const [users, setUsers] = useState([]);
  const [kycDocs, setKycDocs] = useState([]);
  const [kycQueue, setKycQueue] = useState([]);
  const [plans, setPlans] = useState({ autoPlans: [], goals: [] });
  const [directMsgTitle, setDirectMsgTitle] = useState('');
  const [directMsgContext, setDirectMsgContext] = useState('');
  const [directMsgEmail, setDirectMsgEmail] = useState(true);
  const [directMsgSMS, setDirectMsgSMS] = useState(false);
  const [sendingDirectMsg, setSendingDirectMsg] = useState(false);
  
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [kycFilter, setKycFilter] = useState('all'); // all, pending, verified, rejected
  const [activeFilter, setActiveFilter] = useState('all'); // all, active, deactivated

  // Selected User for detailed customer monitoring
  const [monitoredUser, setMonitoredUser] = useState(null);
  const [monitoringDetails, setMonitoringDetails] = useState(null);
  const [monitoringLoading, setMonitoringLoading] = useState(false);

  // Reports Config
  const [reportType, setReportType] = useState('users'); // users, transactions, savings
  const [reportTimeframe, setReportTimeframe] = useState('monthly'); // daily, weekly, monthly, yearly
  const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
  }, [activeTab]);



  // Fetch Stats Overview
  const handleDirectMessageSubmit = async (e) => {
    e.preventDefault();
    if (!directMsgTitle || !directMsgContext) return;
    setSendingDirectMsg(true);
    try {
      const token = session?.access_token;
      await api.post('/notifications/admin/send-direct', {
        userId: monitoringDetails.profile.id,
        title: directMsgTitle,
        message: directMsgContext,
        sendEmail: directMsgEmail,
        sendSMS: directMsgSMS
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('Message sent successfully!');
      setDirectMsgTitle('');
      setDirectMsgContext('');
    } catch (err) {
      console.error('Error sending direct message:', err);
      const msg = err.response?.data?.error || err.message;
      alert(`Failed to send message: ${msg}`);
    } finally {
      setSendingDirectMsg(false);
    }
  };


  const fetchStats = async () => {
    try {
      const res = await api.get('/admin/stats');
      setStats(res.data);
    } catch (err) {
      console.error('Error fetching admin stats:', err);
    }
  };

  // Fetch Users
  const fetchUsers = async () => {
    try {
      const res = await api.get('/admin/users');
      setUsers(res.data);
    } catch (err) {
      console.error('Error fetching admin users:', err);
    }
  };

  // Fetch KYC Docs Queue
  const fetchKycDocs = async () => {
    try {
      const { data, error } = await supabase
        .from('kyc_documents')
        .select('*, profiles(full_name, email:id)')
        .order('uploaded_at', { ascending: false });
      if (error) throw error;
      setKycDocs(data || []);
    } catch (err) {
      console.error('Error fetching KYC documents:', err);
    }
  };

  // Fetch Savings Plans & Goals
  const fetchPlans = async () => {
    try {
      const res = await api.get('/admin/savings-plans');
      setPlans(res.data);
    } catch (err) {
      console.error('Error fetching admin savings plans:', err);
    }
  };

  // Initial Load
  const loadDashboardData = async () => {
    setLoading(true);
    await Promise.all([fetchStats(), fetchUsers(), fetchKycDocs(), fetchPlans()]);
    setLoading(false);
  };

  useEffect(() => {
    if (isAdmin) {
      loadDashboardData();
    }
  }, [isAdmin]);

  // Actions
  const toggleUserActive = async (userId, currentStatus) => {
    setActionLoading(true);
    try {
      const res = await api.post(`/admin/users/${userId}/toggle-active`, { is_active: !currentStatus });
      alert(res.data.message);
      await fetchUsers();
      await fetchStats();
      if (monitoredUser && monitoredUser.id === userId) {
        await loadCustomerMonitoring(userId);
      }
    } catch (err) {
      console.error('Failed to toggle user status:', err);
      alert(err.response?.data?.error || 'Failed to update user status');
    } finally {
      setActionLoading(false);
    }
  };

  const deleteUser = async (userId) => {
    if (!window.confirm('WARNING: Deleting this user is permanent and will cascade delete all wallets, savings goals, auto plans, and transaction logs. Proceed?')) {
      return;
    }
    setActionLoading(true);
    try {
      const res = await api.delete(`/admin/users/${userId}`);
      alert(res.data.message);
      setMonitoredUser(null);
      await fetchUsers();
      await fetchStats();
    } catch (err) {
      console.error('Failed to delete user:', err);
      alert(err.response?.data?.error || 'Failed to delete user');
    } finally {
      setActionLoading(false);
    }
  };

  const updateKycStatus = async (docId, newStatus, reason = null) => {
    setActionLoading(true);
    try {
      // Direct supabase update or via admin endpoints
      const { error } = await supabase
        .from('kyc_documents')
        .update({ status: newStatus, rejection_reason: reason })
        .eq('id', docId);
      
      if (error) throw error;
      
      // Update profile kyc_status accordingly
      const doc = kycDocs.find(d => d.id === docId);
      if (doc) {
        const { error: profileError } = await supabase
          .from('profiles')
          .update({ kyc_status: newStatus === 'approved' ? 'verified' : newStatus === 'rejected' ? 'rejected' : 'in_progress' })
          .eq('id', doc.user_id);
        if (profileError) throw profileError;
      }

      alert(`KYC Document review set to ${newStatus}`);
      await Promise.all([fetchKycDocs(), fetchUsers(), fetchStats()]);
    } catch (err) {
      console.error('Failed to update KYC status:', err);
      alert('Failed to update KYC document review status.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleKycReject = (docId) => {
    const reason = window.prompt("Please enter a reason for KYC rejection:");
    if (reason !== null) {
      updateKycStatus(docId, 'rejected', reason || "No reason specified");
    }
  };

  const toggleAutoPlan = async (planId, currentStatus) => {
    setActionLoading(true);
    try {
      const res = await api.post(`/admin/savings-plans/auto/${planId}/toggle`, { active: !currentStatus });
      alert(res.data.message);
      await fetchPlans();
    } catch (err) {
      console.error('Failed to toggle savings plan:', err);
      alert('Failed to update savings plan status.');
    } finally {
      setActionLoading(false);
    }
  };

  // Open detailed customer monitor modal
  const loadCustomerMonitoring = async (user) => {
    setMonitoredUser(user);
    setMonitoringLoading(true);
    try {
      const res = await api.get(`/admin/users/${user.id}/monitor`);
      setMonitoringDetails(res.data);
    } catch (err) {
      console.error('Failed to load customer details:', err);
      alert('Error retrieving customer details');
    } finally {
      setMonitoringLoading(false);
    }
  };

  // Export CSV Report
  const exportCSV = () => {
    let headers = [];
    let rows = [];
    let filename = `report_${reportType}_${reportTimeframe}.csv`;

    if (reportType === 'users') {
      headers = ['User ID', 'Full Name', 'SSN', 'Address', 'KYC Status', 'Active Status', 'Created At'];
      rows = users.map(u => [
        u.id, 
        u.full_name || 'N/A', 
        u.ssn || 'N/A', 
        u.address ? `"${u.address.replace(/"/g, '""')}"` : 'N/A', 
        u.kyc_status, 
        u.is_active ? 'Active' : 'Deactivated', 
        u.created_at
      ]);
    } else if (reportType === 'transactions') {
      headers = ['Transaction ID', 'User ID', 'Type', 'Amount', 'Fee', 'Net Amount', 'Created At'];
      // Fetch stats transaction objects or use monitoring stats
      rows = stats.recentActivities.map(tx => [
        tx.id,
        tx.user_id,
        tx.type,
        tx.amount,
        tx.fee,
        tx.net_amount,
        tx.created_at
      ]);
    } else {
      headers = ['Plan ID', 'User ID', 'Plan Type', 'Amount/Target', 'Frequency/Saved', 'Created At'];
      const autoRows = plans.autoPlans.map(p => [p.id, p.user_id, 'Auto Savings', p.amount, p.frequency, p.created_at]);
      const goalRows = plans.goals.map(g => [g.id, g.user_id, 'Goal Based', g.target_amount, g.saved_amount, g.created_at]);
      rows = [...autoRows, ...goalRows];
    }

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export PDF Report
  const exportPDF = () => {
    let reportData = [];
    let repType = 'users-admin';

    if (reportType === 'users') {
      reportData = users;
      repType = 'users-admin';
    } else if (reportType === 'transactions') {
      reportData = stats.recentActivities;
      repType = 'transactions-admin';
    } else {
      reportData = plans; // contains autoPlans and goals
      repType = 'savings-admin';
    }

    generateReportPDF(repType, reportData, {
      fullName: 'System Administrator',
      email: session?.user?.email || 'admin@auemerald.com',
      country: 'United States',
      currencySymbol: '$'
    });
  };

  const handleExportAdminReport = () => {
    const verifiedUsersCount = users.filter(u => u.kyc_status === 'verified').length;
    let totalTaxCollected = 0;
    stats.recentActivities.forEach(tx => {
      totalTaxCollected += parseFloat(tx.tax_amount || 0);
    });

    generateReportPDF('admin-report', {
      totalUsers: stats.totalUsers,
      verifiedUsers: verifiedUsersCount,
      depositsCount: stats.recentActivities.filter(tx => tx.type === 'deposit').length,
      totalDeposits: stats.totalDeposits,
      totalWithdrawals: stats.totalWithdrawals,
      totalTaxCollected: totalTaxCollected,
      taxRules: []
    }, {
      fullName: 'System Administrator',
      email: session?.user?.email || 'admin@auemerald.com',
      country: 'United States',
      currencySymbol: '$'
    });
  };

  // Auth protection
  if (!session) return <Navigate to="/admin-login" replace />;
  if (!isAdmin) return <Navigate to="/dashboard" replace />;

  // Filtered lists
  const filteredUsers = users.filter(u => {
    const matchesSearch = u.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          u.id?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesKyc = kycFilter === 'all' || u.kyc_status === kycFilter;
    const matchesActive = activeFilter === 'all' || 
      (activeFilter === 'active' && u.is_active !== false) || 
      (activeFilter === 'deactivated' && u.is_active === false);
    return matchesSearch && matchesKyc && matchesActive;
  });

  return (
    <div className="dashboard-content" style={{ display: 'flex', flexDirection: 'column', gap: '2rem', width: '100%', margin: '0 auto' }}>
      
      {/* Admin Mobile Header */}
      <header className="card-box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.5rem', marginBottom: 0, border: 'none', borderRadius: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button 
            onClick={() => setShowDrawer(!showDrawer)}
            className="btn btn-outline mobile-only-flex" 
            style={{ padding: '0.5rem', height: '44px', width: '44px', justifyContent: 'center', alignItems: 'center', display: 'none', borderRadius: '50%' }}
          >
            <Menu size={20} />
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Shield color="var(--primary-gold)" size={24} />
            <h2 style={{ fontSize: '1.25rem', color: 'var(--primary-gold)', margin: 0 }}>Admin Portal</h2>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <button className="btn btn-outline" style={{ height: '44px', padding: '0 1rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }} onClick={handleExportAdminReport}>
            <FileText size={16} /> Audit PDF
          </button>
          <button className="btn btn-outline" style={{ height: '44px', padding: '0 1rem' }} onClick={() => signOut()}>
            Sign Out
          </button>
        </div>
      </header>

      {/* Main Admin Portal Grid */}
      <div className="admin-grid-layout" style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: '2rem', position: 'relative' }}>
        
        {/* Navigation Sidebar (Desktop) / Slide-out Drawer (Mobile) */}
        <aside 
          className={`admin-sidebar ${showDrawer ? 'active' : ''}`}
          style={{ 
            display: 'flex', 
            flexDirection: 'column', 
            gap: '0.5rem', 
            background: 'var(--bg-darker)', 
            padding: '1.5rem 1rem', 
            borderRadius: '20px',
            height: 'fit-content'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }} className="mobile-only-flex">
            <span style={{ fontWeight: 'bold', color: 'var(--primary-gold)' }}>NAVIGATION</span>
            <button className="btn btn-outline" style={{ padding: '0.25rem', height: '44px', width: '44px', display: 'flex', justifyContent: 'center', alignItems: 'center', borderRadius: '50%' }} onClick={() => setShowDrawer(false)}>
              <X size={18} />
            </button>
          </div>
          
          <button 
            className={`btn ${activeTab === 'overview' ? 'btn-primary' : 'btn-outline'}`}
            style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.75rem', height: '48px', padding: '0 1rem', border: activeTab === 'overview' ? 'none' : '1px solid var(--glass-border)' }}
            onClick={() => { setActiveTab('overview'); setShowDrawer(false); }}
          >
            <BarChart3 size={18} /> Overview
          </button>
          
          <button 
            className={`btn ${activeTab === 'users' ? 'btn-primary' : 'btn-outline'}`}
            style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.75rem', height: '48px', padding: '0 1rem', border: activeTab === 'users' ? 'none' : '1px solid var(--glass-border)' }}
            onClick={() => { setActiveTab('users'); setShowDrawer(false); }}
          >
            <Users size={18} /> User Governance
          </button>
          
          <button 
            className={`btn ${activeTab === 'kyc' ? 'btn-primary' : 'btn-outline'}`}
            style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.75rem', height: '48px', padding: '0 1rem', border: activeTab === 'kyc' ? 'none' : '1px solid var(--glass-border)' }}
            onClick={() => { setActiveTab('kyc'); setShowDrawer(false); }}
          >
            <FileText size={18} /> KYC Queue
          </button>
          
          <button 
            className={`btn ${activeTab === 'plans' ? 'btn-primary' : 'btn-outline'}`}
            style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.75rem', height: '48px', padding: '0 1rem', border: activeTab === 'plans' ? 'none' : '1px solid var(--glass-border)' }}
            onClick={() => { setActiveTab('plans'); setShowDrawer(false); }}
          >
            <Wallet size={18} /> Savings Plans
          </button>
          
          <button 
            className={`btn ${activeTab === 'reports' ? 'btn-primary' : 'btn-outline'}`}
            style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.75rem', height: '48px', padding: '0 1rem', border: activeTab === 'reports' ? 'none' : '1px solid var(--glass-border)' }}
            onClick={() => { setActiveTab('reports'); setShowDrawer(false); }}
          >
            <FileSpreadsheet size={18} /> Reports & Analytics
          </button>

          <button 
            className={`btn ${activeTab === 'communications' ? 'btn-primary' : 'btn-outline'}`}
            style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.75rem', height: '48px', padding: '0 1rem', border: activeTab === 'communications' ? 'none' : '1px solid var(--glass-border)' }}
            onClick={() => { setActiveTab('communications'); setShowDrawer(false); }}
          >
            <Megaphone size={18} /> Communications
          </button>

          <button 
            className={`btn ${activeTab === 'audit' ? 'btn-primary' : 'btn-outline'}`}
            style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.75rem', height: '48px', padding: '0 1rem', border: activeTab === 'audit' ? 'none' : '1px solid var(--glass-border)' }}
            onClick={() => { setActiveTab('audit'); setShowDrawer(false); }}
          >
            <History size={18} /> Communication Logs
          </button>



        </aside>

        {/* Content Container */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          {loading ? (
            <div className="card-box" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '5rem', border: 'none', borderRadius: '20px' }}>
              <Loader2 className="animate-spin" size={48} color="var(--primary-gold)" />
            </div>
          ) : (
            <>
              {/* TAB 1: OVERVIEW */}
              {activeTab === 'overview' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }} className="animate-fade-in">
                  
                  {/* Dashboard stats layout */}
                  <div className="dashboard-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem' }}>
                    <div className="card-box" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', border: 'none', borderRadius: '20px', marginBottom: 0 }}>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Registered Customers</span>
                      <h2 style={{ fontSize: '2rem', marginTop: '0.5rem', color: 'var(--text-main)', fontWeight: 'bold' }}>{stats.totalUsers}</h2>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.5rem', fontSize: '0.75rem', color: '#166534' }}>
                        <CheckCircle size={12} /> verified: {stats.totalVerified}
                      </div>
                    </div>

                    <div className="card-box" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', border: 'none', borderRadius: '20px', marginBottom: 0 }}>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Total Vault Assets</span>
                      <h2 style={{ fontSize: '2rem', marginTop: '0.5rem', color: 'var(--primary-gold)', fontWeight: 'bold' }}>{formatVal(stats.totalWalletBalance)}</h2>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>Combined customer balances</span>
                    </div>

                    <div className="card-box" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', border: 'none', borderRadius: '20px', marginBottom: 0 }}>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Historical Deposits</span>
                      <h2 style={{ fontSize: '2rem', marginTop: '0.5rem', color: '#166534', fontWeight: 'bold' }}>{formatVal(stats.totalDeposits)}</h2>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>Total in-flows</span>
                    </div>

                    <div className="card-box" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', border: 'none', borderRadius: '20px', marginBottom: 0 }}>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Historical Withdrawals</span>
                      <h2 style={{ fontSize: '2rem', marginTop: '0.5rem', color: '#991b1b', fontWeight: 'bold' }}>{formatVal(stats.totalWithdrawals)}</h2>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>Total out-flows</span>
                    </div>
                  </div>

                  {/* Secondary overview stats */}
                  <div className="dashboard-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem' }}>
                    <div className="card-box" style={{ padding: '1.25rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: 'none', borderRadius: '20px', marginBottom: 0 }}>
                      <div>
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Active Accounts</span>
                        <h3 style={{ fontSize: '1.5rem', marginTop: '0.25rem', color: 'var(--text-main)' }}>{stats.totalActive}</h3>
                      </div>
                      <Users size={24} color="var(--primary-gold)" />
                    </div>

                    <div className="card-box" style={{ padding: '1.25rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: 'none', borderRadius: '20px', marginBottom: 0 }}>
                      <div>
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Accumulation Plans</span>
                        <h3 style={{ fontSize: '1.5rem', marginTop: '0.25rem', color: 'var(--text-main)' }}>{stats.totalSavingsPlans}</h3>
                      </div>
                      <Wallet size={24} color="var(--primary-gold)" />
                    </div>

                    <div className="card-box" style={{ padding: '1.25rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: 'none', borderRadius: '20px', marginBottom: 0 }}>
                      <div>
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Global Transactions</span>
                        <h3 style={{ fontSize: '1.5rem', marginTop: '0.25rem', color: 'var(--text-main)' }}>{stats.totalTransactions}</h3>
                      </div>
                      <Activity size={24} color="var(--primary-gold)" />
                    </div>
                  </div>

                  {/* Recent Activity Stream */}
                  <div className="card-box" style={{ border: 'none', borderRadius: '20px', padding: '2rem' }}>
                    <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Activity size={20} color="var(--primary-gold)" /> Global Transaction Stream
                    </h3>
                    
                    {stats.recentActivities.length === 0 ? (
                      <p style={{ color: 'var(--text-muted)' }}>No recent transactions logged.</p>
                    ) : (
                      <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                          <thead>
                            <tr style={{ borderBottom: '2px solid var(--glass-border)' }}>
                              <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>Investor</th>
                              <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>Transaction Type</th>
                              <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>Fee</th>
                              <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>Amount</th>
                              <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)', textAlign: 'right' }}>Date</th>
                            </tr>
                          </thead>
                          <tbody>
                            {stats.recentActivities.map(tx => (
                              <tr key={tx.id} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                                <td style={{ padding: '1rem 0.5rem' }}>
                                  <strong>{tx.profiles?.full_name || 'System User'}</strong>
                                </td>
                                <td style={{ padding: '1rem 0.5rem', textTransform: 'capitalize' }}>
                                  <span style={{ 
                                    padding: '0.25rem 0.5rem', 
                                    borderRadius: '8px', 
                                    fontSize: '0.8rem',
                                    fontWeight: '600',
                                    background: tx.type === 'deposit' ? 'rgba(22, 101, 52, 0.08)' : tx.type === 'withdrawal' ? 'rgba(153, 27, 27, 0.08)' : 'rgba(212, 175, 55, 0.08)',
                                    color: tx.type === 'deposit' ? '#166534' : tx.type === 'withdrawal' ? '#991b1b' : '#854d0e'
                                  }}>
                                    {tx.type.replace('_', ' ')}
                                  </span>
                                </td>
                                <td style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>{formatVal(tx.fee)}</td>
                                <td style={{ padding: '1rem 0.5rem', fontWeight: 'bold' }}>{formatVal(tx.amount)}</td>
                                <td style={{ padding: '1rem 0.5rem', textAlign: 'right', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                                  {new Date(tx.created_at).toLocaleString()}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: USER GOVERNANCE */}
              {activeTab === 'users' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }} className="animate-fade-in">
                  
                  {/* Governance Filters */}
                  <div className="card-box" style={{ border: 'none', borderRadius: '20px', padding: '1.5rem', display: 'flex', flexWrap: 'wrap', gap: '1.5rem', alignItems: 'center' }}>
                    <div style={{ flex: '1 1 300px', display: 'flex', alignItems: 'center', background: 'var(--bg-dark)', padding: '0.5rem 1rem', borderRadius: '20px', border: '1px solid var(--glass-border)' }}>
                      <Search size={18} color="var(--text-muted)" style={{ marginRight: '0.5rem' }} />
                      <input 
                        type="text" 
                        placeholder="Search users by name, account ID..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        style={{ background: 'transparent', border: 'none', outline: 'none', width: '100%', color: 'var(--text-main)', fontFamily: 'inherit' }}
                      />
                    </div>

                    <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                      <select 
                        value={kycFilter}
                        onChange={(e) => setKycFilter(e.target.value)}
                        className="currency-select"
                        style={{ height: '44px', background: 'var(--bg-dark)' }}
                      >
                        <option value="all">All KYC Statuses</option>
                        <option value="pending">Pending KYC</option>
                        <option value="verified">Verified KYC</option>
                        <option value="rejected">Rejected KYC</option>
                      </select>

                      <select 
                        value={activeFilter}
                        onChange={(e) => setActiveFilter(e.target.value)}
                        className="currency-select"
                        style={{ height: '44px', background: 'var(--bg-dark)' }}
                      >
                        <option value="all">All Activity Statuses</option>
                        <option value="active">Active Accounts</option>
                        <option value="deactivated">Deactivated Accounts</option>
                      </select>
                    </div>
                  </div>

                  {/* Users List Table */}
                  <div className="card-box" style={{ border: 'none', borderRadius: '20px', padding: '2rem' }}>
                    <h3 style={{ marginBottom: '1.5rem' }}>Registered User Directory</h3>

                    {filteredUsers.length === 0 ? (
                      <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>No users match the search filters.</p>
                    ) : (
                      <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                          <thead>
                            <tr style={{ borderBottom: '2px solid var(--glass-border)' }}>
                              <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>Name / Email</th>
                              <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>KYC Status</th>
                              <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>Wallet Balance</th>
                              <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>Governance</th>
                              <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)', textAlign: 'right' }}>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredUsers.map(user => (
                              <tr key={user.id} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                                <td style={{ padding: '1rem 0.5rem' }}>
                                  <strong>{user.full_name || 'N/A'}</strong>
                                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>{user.email || user.id}</div>
                                </td>
                                <td style={{ padding: '1rem 0.5rem' }}>
                                  <span style={{ 
                                    padding: '0.25rem 0.75rem', 
                                    borderRadius: '20px', 
                                    fontSize: '0.8rem',
                                    fontWeight: '600',
                                    background: user.kyc_status === 'verified' ? '#dcfce7' : user.kyc_status === 'rejected' ? '#fee2e2' : '#fef9c3',
                                    color: user.kyc_status === 'verified' ? '#166534' : user.kyc_status === 'rejected' ? '#991b1b' : '#854d0e'
                                  }}>
                                    {user.kyc_status?.toUpperCase() || 'PENDING'}
                                  </span>
                                </td>
                                <td style={{ padding: '1rem 0.5rem', fontWeight: 'bold' }}>
                                  {formatVal(user.wallets?.balance || 0)}
                                </td>
                                <td style={{ padding: '1rem 0.5rem' }}>
                                  <button 
                                    onClick={() => toggleUserActive(user.id, user.is_active !== false)}
                                    disabled={actionLoading || user.is_admin}
                                    className={`btn ${user.is_active !== false ? 'btn-outline' : 'btn-primary'}`}
                                    style={{ 
                                      padding: '0.25rem 0.75rem', 
                                      fontSize: '0.8rem', 
                                      height: '36px', 
                                      minWidth: '100px',
                                      borderColor: user.is_active !== false ? '#dcfce7' : '',
                                      color: user.is_active !== false ? '#166534' : '#fff'
                                    }}
                                  >
                                    {user.is_active !== false ? 'Active' : 'Deactivated'}
                                  </button>
                                </td>
                                <td style={{ padding: '1rem 0.5rem', textAlign: 'right' }}>
                                  <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                                    <button 
                                      onClick={() => loadCustomerMonitoring(user)}
                                      className="btn btn-outline"
                                      style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem', height: '36px' }}
                                    >
                                      Monitor
                                    </button>
                                    <button 
                                      onClick={() => deleteUser(user.id)}
                                      disabled={actionLoading || user.is_admin}
                                      className="btn btn-outline"
                                      style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem', height: '36px', borderColor: '#ef4444', color: '#ef4444' }}
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: KYC QUEUE */}
              {activeTab === 'kyc' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }} className="animate-fade-in">
                  
                  {/* KYC review queue */}
                  <div className="card-box" style={{ border: 'none', borderRadius: '20px', padding: '2rem' }}>
                    <h3 style={{ marginBottom: '1.5rem' }}>KYC verification Review Queue</h3>

                    {kycDocs.length === 0 ? (
                      <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>No KYC documents uploaded in queue.</p>
                    ) : (
                      <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                          <thead>
                            <tr style={{ borderBottom: '2px solid var(--glass-border)' }}>
                              <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>User</th>
                              <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>Document Type</th>
                              <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>Status</th>
                              <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>Uploaded</th>
                              <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)', textAlign: 'right' }}>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {kycDocs.map(doc => (
                              <tr key={doc.id} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                                <td style={{ padding: '1rem 0.5rem' }}>
                                  <strong>{doc.profiles?.full_name || 'Unknown User'}</strong>
                                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{doc.profiles?.email || doc.user_id}</div>
                                </td>
                                <td style={{ padding: '1rem 0.5rem', textTransform: 'capitalize' }}>
                                  {doc.document_type.replace('_', ' ')}
                                </td>
                                <td style={{ padding: '1rem 0.5rem' }}>
                                  <span style={{ 
                                    padding: '0.25rem 0.75rem', 
                                    borderRadius: '20px', 
                                    fontSize: '0.85rem',
                                    fontWeight: '600',
                                    background: doc.status === 'approved' ? '#dcfce7' : doc.status === 'rejected' ? '#fee2e2' : '#fef9c3',
                                    color: doc.status === 'approved' ? '#166534' : doc.status === 'rejected' ? '#991b1b' : '#854d0e'
                                  }}>
                                    {doc.status.toUpperCase()}
                                  </span>
                                </td>
                                <td style={{ padding: '1rem 0.5rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                                  {new Date(doc.uploaded_at).toLocaleDateString()}
                                </td>
                                <td style={{ padding: '1rem 0.5rem', textAlign: 'right' }}>
                                  <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                                    <a 
                                      href={`${supabase.storage.from('kyc-documents').getPublicUrl(doc.file_url).data.publicUrl}`} 
                                      target="_blank" 
                                      rel="noreferrer"
                                      className="btn btn-outline" 
                                      style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem', height: '36px', display: 'flex', alignItems: 'center' }}
                                    >
                                      View File
                                    </a>
                                    {doc.status === 'pending' && (
                                      <>
                                        <button 
                                          onClick={() => updateKycStatus(doc.id, 'approved')} 
                                          className="btn btn-primary" 
                                          style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem', height: '36px', minWidth: '44px' }}
                                        >
                                          <CheckCircle size={16} />
                                        </button>
                                        <button 
                                          onClick={() => handleKycReject(doc.id)} 
                                          className="btn btn-outline" 
                                          style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem', height: '36px', color: '#ef4444', borderColor: '#ef4444', minWidth: '44px' }}
                                        >
                                          <XCircle size={16} />
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: SAVINGS PLANS */}
              {activeTab === 'plans' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }} className="animate-fade-in">
                  
                  {/* Auto-Savings Plans */}
                  <div className="card-box" style={{ border: 'none', borderRadius: '20px', padding: '2rem' }}>
                    <h3 style={{ marginBottom: '1.5rem' }}>Auto-Savings accumulation Plans</h3>
                    
                    {plans.autoPlans.length === 0 ? (
                      <p style={{ color: 'var(--text-muted)' }}>No auto-savings plans currently configured.</p>
                    ) : (
                      <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                          <thead>
                            <tr style={{ borderBottom: '2px solid var(--glass-border)' }}>
                              <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>User</th>
                              <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>Amount</th>
                              <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>Frequency</th>
                              <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>Active Status</th>
                              <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)', textAlign: 'right' }}>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {plans.autoPlans.map(plan => (
                              <tr key={plan.id} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                                <td style={{ padding: '1rem 0.5rem' }}>
                                  <strong>{plan.profiles?.full_name || 'System User'}</strong>
                                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{plan.user_id}</div>
                                </td>
                                <td style={{ padding: '1rem 0.5rem', fontWeight: 'bold' }}>{formatVal(plan.amount)}</td>
                                <td style={{ padding: '1rem 0.5rem', textTransform: 'capitalize' }}>{plan.frequency}</td>
                                <td style={{ padding: '1rem 0.5rem' }}>
                                  <span style={{ 
                                    padding: '0.25rem 0.5rem', 
                                    borderRadius: '8px', 
                                    fontSize: '0.8rem',
                                    fontWeight: '600',
                                    background: plan.active ? '#dcfce7' : '#fee2e2',
                                    color: plan.active ? '#166534' : '#991b1b'
                                  }}>
                                    {plan.active ? 'ACTIVE' : 'DISABLED'}
                                  </span>
                                </td>
                                <td style={{ padding: '1rem 0.5rem', textAlign: 'right' }}>
                                  <button 
                                    onClick={() => toggleAutoPlan(plan.id, plan.active)}
                                    className={`btn ${plan.active ? 'btn-outline' : 'btn-primary'}`}
                                    style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem', height: '36px' }}
                                  >
                                    {plan.active ? 'Disable' : 'Enable'}
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Goal-based plans */}
                  <div className="card-box" style={{ border: 'none', borderRadius: '20px', padding: '2rem' }}>
                    <h3 style={{ marginBottom: '1.5rem' }}>Goal-Based savings Plans</h3>

                    {plans.goals.length === 0 ? (
                      <p style={{ color: 'var(--text-muted)' }}>No savings goals currently configured.</p>
                    ) : (
                      <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                          <thead>
                            <tr style={{ borderBottom: '2px solid var(--glass-border)' }}>
                              <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>User</th>
                              <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>Goal Name</th>
                              <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>Target Amount</th>
                              <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)' }}>Saved Amount</th>
                              <th style={{ padding: '1rem 0.5rem', color: 'var(--text-muted)', textAlign: 'right' }}>Progression</th>
                            </tr>
                          </thead>
                          <tbody>
                            {plans.goals.map(goal => {
                              const pct = goal.target_amount > 0 ? Math.min(100, Math.round((goal.saved_amount / goal.target_amount) * 100)) : 0;
                              return (
                                <tr key={goal.id} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                                  <td style={{ padding: '1rem 0.5rem' }}>
                                    <strong>{goal.profiles?.full_name || 'System User'}</strong>
                                  </td>
                                  <td style={{ padding: '1rem 0.5rem', fontWeight: '500' }}>{goal.name}</td>
                                  <td style={{ padding: '1rem 0.5rem', fontWeight: 'bold' }}>{formatVal(goal.target_amount)}</td>
                                  <td style={{ padding: '1rem 0.5rem', color: 'var(--primary-gold)', fontWeight: 'bold' }}>{formatVal(goal.saved_amount)}</td>
                                  <td style={{ padding: '1rem 0.5rem', textAlign: 'right', fontWeight: 'bold', color: pct === 100 ? '#166534' : 'var(--text-main)' }}>
                                    {pct}%
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 5: REPORTS & ANALYTICS */}
              {activeTab === 'reports' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }} className="animate-fade-in">
                  
                  {/* Reports builder form */}
                  <div className="card-box" style={{ border: 'none', borderRadius: '20px', padding: '2rem' }}>
                    <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <BarChart3 size={20} color="var(--primary-gold)" /> Dynamic Report builder
                    </h3>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', marginBottom: '2rem' }}>
                      <div style={{ flex: '1 1 200px', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        <label style={{ fontSize: '0.85rem', fontWeight: '600' }}>Report Category</label>
                        <select 
                          value={reportType}
                          onChange={(e) => setReportType(e.target.value)}
                          className="currency-select"
                          style={{ height: '44px', width: '100%', background: 'var(--bg-dark)' }}
                        >
                          <option value="users">Registered Customers List</option>
                          <option value="transactions">Transactions & Flow Streams</option>
                          <option value="savings">Savings & Goals Plans</option>
                        </select>
                      </div>

                      <div style={{ flex: '1 1 200px', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        <label style={{ fontSize: '0.85rem', fontWeight: '600' }}>Time Frame</label>
                        <select 
                          value={reportTimeframe}
                          onChange={(e) => setReportTimeframe(e.target.value)}
                          className="currency-select"
                          style={{ height: '44px', width: '100%', background: 'var(--bg-dark)' }}
                        >
                          <option value="daily">Daily report</option>
                          <option value="weekly">Weekly report</option>
                          <option value="monthly">Monthly report</option>
                          <option value="yearly">Yearly report</option>
                        </select>
                      </div>

                      <div style={{ flex: '1 1 200px', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        <label style={{ fontSize: '0.85rem', fontWeight: '600' }}>Reference Date</label>
                        <input 
                          type="date"
                          value={reportDate}
                          onChange={(e) => setReportDate(e.target.value)}
                          className="currency-select"
                          style={{ height: '44px', width: '100%', background: 'var(--bg-dark)' }}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                      <button 
                        onClick={exportPDF}
                        className="btn btn-primary"
                        style={{ height: '44px', display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--primary-gold)' }}
                      >
                        <FileText size={18} /> Export Document (PDF)
                      </button>
                      <button 
                        onClick={exportCSV}
                        className="btn btn-outline"
                        style={{ height: '44px', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                      >
                        <FileSpreadsheet size={18} /> Export Spreadsheet (Excel/CSV)
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 6: COMMUNICATIONS GOVERNANCE */}
              {activeTab === 'communications' && (
                <AdminAnnouncements />
              )}

              {/* TAB 7: COMMUNICATION AUDIT LOGS */}
              {activeTab === 'audit' && (
                <div className="card-box animate-fade-in" style={{ border: 'none', borderRadius: '20px', padding: '2rem' }}>
                  <NotificationHistory isEmbed={true} />
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {/* Customer Monitoring Modal overlay */}
      {monitoredUser && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(61, 53, 46, 0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: '1rem' }}>
          <div className="dashboard-card animate-fade-in" style={{ maxWidth: '750px', width: '100%', maxHeight: '90vh', overflowY: 'auto', padding: '2rem', background: '#FDFDFB' }}>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '1rem' }}>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Users size={22} color="var(--primary-gold)" /> Customer Monitor: {monitoredUser.full_name || 'User Details'}
              </h3>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                {monitoringDetails && (
                  <button 
                    onClick={() => {
                      generateReportPDF('user-report', monitoringDetails, {
                        fullName: monitoringDetails.profile?.full_name,
                        email: monitoringDetails.profile?.id || '',
                        country: monitoringDetails.profile?.country || 'United States',
                        currencySymbol: '$'
                      });
                    }}
                    className="btn btn-outline"
                    style={{ height: '36px', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.8rem', padding: '0 0.75rem' }}
                  >
                    <FileText size={14} /> Export Portfolio PDF
                  </button>
                )}
                <button 
                  onClick={() => setMonitoredUser(null)} 
                  className="btn btn-outline" 
                  style={{ padding: '0.25rem', height: '36px', width: '36px', display: 'flex', justifyContent: 'center', alignItems: 'center', borderRadius: '50%' }}
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {monitoringLoading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
                <Loader2 className="animate-spin" size={32} color="var(--primary-gold)" />
              </div>
            ) : monitoringDetails ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                
                {/* Profile Grid metadata */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem' }}>
                  <div style={{ background: 'var(--bg-dark)', padding: '1rem', borderRadius: '12px' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Registered Date</div>
                    <div style={{ fontWeight: '600', marginTop: '0.25rem' }}>
                      {new Date(monitoringDetails.profile.created_at).toLocaleDateString()}
                    </div>
                  </div>
                  <div style={{ background: 'var(--bg-dark)', padding: '1rem', borderRadius: '12px' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Current Balance</div>
                    <div style={{ fontWeight: 'bold', fontSize: '1.25rem', color: 'var(--primary-gold)', marginTop: '0.25rem' }}>
                      {formatVal(monitoringDetails.balance)}
                    </div>
                  </div>
                  <div style={{ background: 'var(--bg-dark)', padding: '1rem', borderRadius: '12px' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>KYC Status</div>
                    <div style={{ fontWeight: '600', color: monitoringDetails.profile.kyc_status === 'verified' ? '#166534' : '#854d0e', marginTop: '0.25rem', textTransform: 'uppercase' }}>
                      {monitoringDetails.profile.kyc_status || 'PENDING'}
                    </div>
                  </div>
                </div>

                {/* Profile Detail Addresses */}
                <div style={{ background: 'var(--bg-dark)', padding: '1rem', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.9rem' }}>
                  <div><strong>Email/ID:</strong> {monitoringDetails.profile.id}</div>
                  <div><strong>Address:</strong> {monitoringDetails.profile.address || 'Not Provided'}</div>
                  <div><strong>Phone Number:</strong> {monitoringDetails.profile.phone_number || 'Not Provided'}</div>
                  <div><strong>SSN Verification:</strong> {monitoringDetails.profile.ssn ? '••••-••-•••' : 'Not Provided'}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
                    <strong>Account Status:</strong> 
                    <span style={{ fontWeight: 'bold', color: monitoringDetails.profile.is_active !== false ? '#166534' : '#991b1b' }}>
                      {monitoringDetails.profile.is_active !== false ? 'ACTIVE' : 'DEACTIVATED'}
                    </span>
                  </div>
                </div>

                {/* Tab layout: user transactions */}
                <div>
                  <h4 style={{ marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Activity size={16} /> Transaction History
                  </h4>
                  {monitoringDetails.transactions.length === 0 ? (
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No transactions found for this user.</p>
                  ) : (
                    <div style={{ maxHeight: '180px', overflowY: 'auto', border: '1px solid var(--glass-border)', borderRadius: '12px' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                        <thead>
                          <tr style={{ background: 'var(--bg-dark)', borderBottom: '1px solid var(--glass-border)' }}>
                            <th style={{ padding: '0.75rem' }}>Type</th>
                            <th style={{ padding: '0.75rem' }}>Amount</th>
                            <th style={{ padding: '0.75rem' }}>Fee</th>
                            <th style={{ padding: '0.75rem' }}>Net Amount</th>
                            <th style={{ padding: '0.75rem', textAlign: 'right' }}>Date</th>
                          </tr>
                        </thead>
                        <tbody>
                          {monitoringDetails.transactions.map(t => (
                            <tr key={t.id} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                              <td style={{ padding: '0.75rem', textTransform: 'capitalize' }}>{t.type.replace('_', ' ')}</td>
                              <td style={{ padding: '0.75rem', fontWeight: 'bold' }}>{formatVal(t.amount)}</td>
                              <td style={{ padding: '0.75rem', color: 'var(--text-muted)' }}>{formatVal(t.fee)}</td>
                              <td style={{ padding: '0.75rem', fontWeight: 'bold' }}>{formatVal(t.net_amount)}</td>
                              <td style={{ padding: '0.75rem', textAlign: 'right', color: 'var(--text-muted)' }}>
                                {new Date(t.created_at).toLocaleDateString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Tab layout: user accumulation plans */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem' }}>
                  <div>
                    <h4 style={{ marginBottom: '0.5rem' }}>Auto-Savings Plans</h4>
                    {monitoringDetails.autoPlans.length === 0 ? (
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No plans created.</p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {monitoringDetails.autoPlans.map(p => (
                          <div key={p.id} style={{ background: 'var(--bg-dark)', padding: '0.75rem', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem' }}>
                            <div>
                              <strong>{formatVal(p.amount)}</strong> / {p.frequency}
                            </div>
                            <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: p.active ? '#166534' : '#991b1b' }}>
                              {p.active ? 'ACTIVE' : 'DISABLED'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <h4 style={{ marginBottom: '0.5rem' }}>Savings Goals</h4>
                    {monitoringDetails.goals.length === 0 ? (
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No goals created.</p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {monitoringDetails.goals.map(g => {
                          const pct = g.target_amount > 0 ? Math.min(100, Math.round((g.saved_amount / g.target_amount) * 100)) : 0;
                          return (
                            <div key={g.id} style={{ background: 'var(--bg-dark)', padding: '0.75rem', borderRadius: '12px', fontSize: '0.85rem' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                                <strong>{g.name}</strong>
                                <span>{pct}%</span>
                              </div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                Saved: {formatVal(g.saved_amount)} of {formatVal(g.target_amount)}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* User KYC Documents */}
                <div>
                  <h4 style={{ marginBottom: '0.75rem' }}>Submitted KYC Documents</h4>
                  {monitoringDetails.kycDocs && monitoringDetails.kycDocs.length === 0 ? (
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No KYC documents submitted by this user.</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {monitoringDetails.kycDocs && monitoringDetails.kycDocs.map(doc => (
                        <div key={doc.id} style={{ background: 'var(--bg-dark)', padding: '0.75rem 1rem', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem' }}>
                          <div>
                            <span style={{ textTransform: 'capitalize', fontWeight: 'bold' }}>{doc.document_type.replace('_', ' ')}</span>
                            <span style={{ 
                              marginLeft: '0.5rem',
                              padding: '0.1rem 0.4rem', 
                              borderRadius: '4px', 
                              fontSize: '0.75rem',
                              background: doc.status === 'approved' ? '#dcfce7' : doc.status === 'rejected' ? '#fee2e2' : '#fef9c3',
                              color: doc.status === 'approved' ? '#166534' : doc.status === 'rejected' ? '#991b1b' : '#854d0e'
                            }}>
                              {doc.status.toUpperCase()}
                            </span>
                          </div>
                          <a 
                            href={`${supabase.storage.from('kyc-documents').getPublicUrl(doc.file_url).data.publicUrl}`} 
                            target="_blank" 
                            rel="noreferrer"
                            className="btn btn-outline"
                            style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', height: '30px', display: 'flex', alignItems: 'center' }}
                          >
                            View
                          </a>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Send Direct Notification Form */}
                <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '1.5rem' }}>
                  <h4 style={{ marginBottom: '0.75rem' }}>Send Direct Message</h4>
                  <form onSubmit={handleDirectMessageSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                      <input 
                        type="text" 
                        required
                        placeholder="Message Title" 
                        className="currency-select"
                        style={{ background: 'var(--bg-dark)', height: '40px', fontSize: '0.85rem' }}
                        value={directMsgTitle}
                        onChange={(e) => setDirectMsgTitle(e.target.value)}
                      />
                      <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.8rem', cursor: 'pointer' }}>
                          <input 
                            type="checkbox" 
                            checked={directMsgEmail} 
                            onChange={(e) => setDirectMsgEmail(e.target.checked)} 
                          /> Send Email
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.8rem', cursor: 'pointer' }}>
                          <input 
                            type="checkbox" 
                            checked={directMsgSMS} 
                            onChange={(e) => setDirectMsgSMS(e.target.checked)} 
                          /> Send SMS
                        </label>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '1rem' }}>
                      <textarea 
                        required
                        rows={2}
                        placeholder="Type direct message context..." 
                        className="currency-select"
                        style={{ flex: 1, background: 'var(--bg-dark)', height: 'auto', padding: '0.5rem', fontSize: '0.85rem' }}
                        value={directMsgContext}
                        onChange={(e) => setDirectMsgContext(e.target.value)}
                      />
                      <button 
                        type="submit" 
                        disabled={sendingDirectMsg} 
                        className="btn btn-primary"
                        style={{ height: '48px', padding: '0 1rem', background: 'var(--primary-gold)', width: 'auto', alignSelf: 'flex-end' }}
                      >
                        {sendingDirectMsg ? 'Sending...' : 'Send Message'}
                      </button>
                    </div>
                  </form>
                </div>

                {/* Governance panel in details */}
                <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <button 
                    onClick={() => toggleUserActive(monitoringDetails.profile.id, monitoringDetails.profile.is_active !== false)}
                    disabled={actionLoading || monitoringDetails.profile.is_admin}
                    className={`btn ${monitoringDetails.profile.is_active !== false ? 'btn-primary' : 'btn-outline'}`}
                    style={{ height: '44px', padding: '0 1.5rem' }}
                  >
                    {monitoringDetails.profile.is_active !== false ? 'Deactivate User Account' : 'Activate User Account'}
                  </button>
                  <button 
                    onClick={() => deleteUser(monitoringDetails.profile.id)}
                    disabled={actionLoading || monitoringDetails.profile.is_admin}
                    className="btn btn-outline"
                    style={{ height: '44px', padding: '0 1.5rem', borderColor: '#ef4444', color: '#ef4444' }}
                  >
                    Delete Account
                  </button>
                </div>

              </div>
            ) : null}

          </div>
        </div>
      )}

    </div>
  );
};

export default AdminDashboard;
