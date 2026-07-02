import express from 'express';
import { getSupabaseClient } from '../utils/supabase.js';
import { requireAdmin } from '../utils/auth.js';

const router = express.Router();

// 1. Get Dashboard Statistics
router.get('/stats', requireAdmin, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  try {
    // Registered Users count
    const { count: totalUsers, error: err1 } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true });
    if (err1) throw err1;

    // Verified Users count
    const { count: totalVerified, error: err2 } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .eq('kyc_status', 'verified');
    if (err2) throw err2;

    // Active Users count (is_active = true)
    const { count: totalActive, error: err3 } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true);
    if (err3) throw err3;

    // Total Wallet Balance
    const { data: wallets, error: err4 } = await supabase
      .from('wallets')
      .select('balance');
    if (err4) throw err4;
    const totalWalletBalance = wallets.reduce((acc, curr) => acc + parseFloat(curr.balance || 0), 0);

    // Total Deposits
    const { data: deposits, error: err5 } = await supabase
      .from('transactions')
      .select('amount')
      .eq('type', 'deposit');
    if (err5) throw err5;
    const totalDeposits = deposits.reduce((acc, curr) => acc + parseFloat(curr.amount || 0), 0);

    // Total Withdrawals
    const { data: withdrawals, error: err6 } = await supabase
      .from('transactions')
      .select('amount')
      .eq('type', 'withdrawal');
    if (err6) throw err6;
    const totalWithdrawals = withdrawals.reduce((acc, curr) => acc + parseFloat(curr.amount || 0), 0);

    // Total Savings Plans
    const { count: totalSavingsPlans, error: err7 } = await supabase
      .from('auto_savings_plans')
      .select('*', { count: 'exact', head: true });
    if (err7) throw err7;

    // Total Transactions
    const { count: totalTransactions, error: err8 } = await supabase
      .from('transactions')
      .select('*', { count: 'exact', head: true });
    if (err8) throw err8;

    // Recent Activities (latest 10 transactions joined with profiles)
    const { data: recentTransactions, error: err9 } = await supabase
      .from('transactions')
      .select(`
        *,
        profiles(full_name)
      `)
      .order('created_at', { ascending: false })
      .limit(10);
    if (err9) throw err9;

    res.status(200).json({
      totalUsers: totalUsers || 0,
      totalVerified: totalVerified || 0,
      totalActive: totalActive || 0,
      totalWalletBalance,
      totalDeposits,
      totalWithdrawals,
      totalSavingsPlans: totalSavingsPlans || 0,
      totalTransactions: totalTransactions || 0,
      recentActivities: recentTransactions || []
    });
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    res.status(500).json({ error: error.message });
  }
});

// 2. Get All Users List
router.get('/users', requireAdmin, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  try {
    const { data: profiles, error: profileErr } = await supabase
      .from('profiles')
      .select(`
        *,
        wallets(balance)
      `)
      .order('created_at', { ascending: false });

    if (profileErr) throw profileErr;
    res.status(200).json(profiles || []);
  } catch (error) {
    console.error('Error fetching admin users:', error);
    res.status(500).json({ error: error.message });
  }
});

// 3. Toggle User Active Status (Activation / Deactivation)
router.post('/users/:id/toggle-active', requireAdmin, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  const { id } = req.params;
  const { is_active } = req.body;

  if (typeof is_active !== 'boolean') {
    return res.status(400).json({ error: 'is_active state must be a boolean' });
  }

  try {
    const { data, error } = await supabase
      .from('profiles')
      .update({ is_active })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    res.status(200).json({ message: `User account status updated to ${is_active ? 'active' : 'deactivated'}`, user: data });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 4. Delete User Account
router.delete('/users/:id', requireAdmin, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  const { id } = req.params;
  try {
    const { error } = await supabase
      .from('profiles')
      .delete()
      .eq('id', id);

    if (error) throw error;
    res.status(200).json({ message: 'User account deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 5. Get All Savings Plans
router.get('/savings-plans', requireAdmin, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  try {
    // Fetch auto savings plans
    const { data: autoPlans, error: autoErr } = await supabase
      .from('auto_savings_plans')
      .select(`
        *,
        profiles(full_name)
      `)
      .order('created_at', { ascending: false });
    if (autoErr) throw autoErr;

    // Fetch goals
    const { data: goals, error: goalErr } = await supabase
      .from('savings_goals')
      .select(`
        *,
        profiles(full_name)
      `)
      .order('created_at', { ascending: false });
    if (goalErr) throw goalErr;

    res.status(200).json({
      autoPlans: autoPlans || [],
      goals: goals || []
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 6. Toggle Auto Savings Plan Active Status
router.post('/savings-plans/auto/:id/toggle', requireAdmin, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  const { id } = req.params;
  const { active } = req.body;

  if (typeof active !== 'boolean') {
    return res.status(400).json({ error: 'active state must be a boolean' });
  }

  try {
    const { data, error } = await supabase
      .from('auto_savings_plans')
      .update({ active })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    res.status(200).json({ message: `Savings plan status updated to ${active ? 'active' : 'disabled'}`, plan: data });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 7. Get Customer Monitoring Detail
router.get('/users/:id/monitor', requireAdmin, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  const { id } = req.params;
  try {
    // Get profile
    const { data: profile, error: profErr } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', id)
      .single();
    if (profErr) throw profErr;

    // Get wallet
    const { data: wallet, error: wallErr } = await supabase
      .from('wallets')
      .select('*')
      .eq('user_id', id)
      .maybeSingle();
    if (wallErr) throw wallErr;

    // Get transactions
    const { data: transactions, error: txErr } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', id)
      .order('created_at', { ascending: false });
    if (txErr) throw txErr;

    // Get auto savings plans
    const { data: autoPlans, error: plansErr } = await supabase
      .from('auto_savings_plans')
      .select('*')
      .eq('user_id', id)
      .order('created_at', { ascending: false });
    if (plansErr) throw plansErr;

    // Get savings goals
    const { data: goals, error: goalsErr } = await supabase
      .from('savings_goals')
      .select('*')
      .eq('user_id', id)
      .order('created_at', { ascending: false });
    if (goalsErr) throw goalsErr;

    // Get KYC documents
    const { data: kycDocs, error: kycErr } = await supabase
      .from('kyc_documents')
      .select('*')
      .eq('user_id', id)
      .order('uploaded_at', { ascending: false });
    if (kycErr) throw kycErr;

    res.status(200).json({
      profile,
      balance: wallet ? parseFloat(wallet.balance || 0) : 0,
      transactions: transactions || [],
      autoPlans: autoPlans || [],
      goals: goals || [],
      kycDocs: kycDocs || []
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});



export default router;
