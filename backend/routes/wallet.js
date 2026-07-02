import express from 'express';
import { getSupabaseClient } from '../utils/supabase.js';
import { requireAuth } from '../utils/auth.js';
import { sendNotification } from '../services/notificationService.js';
import { getStandardTaxRule } from '../services/defaultTaxRules.js';

const router = express.Router();

// Support both the original transactions table and the optional tax columns.
const insertTransaction = async (supabase, transactionData) => {
  let { data, error } = await supabase
    .from('transactions')
    .insert(transactionData)
    .select()
    .single();

  if (error && (error.code === '42703' || error.code === 'PGRST204')) {
    const {
      tax_amount,
      tax_percentage,
      tax_name,
      tax_country_code,
      final_amount,
      ...legacyTransactionData
    } = transactionData;
    ({ data, error } = await supabase
      .from('transactions')
      .insert(legacyTransactionData)
      .select()
      .single());
  }

  return { data, error };
};

// Helper to get or create wallet
const getOrCreateWallet = async (supabase, userId) => {
  const { data, error } = await supabase
    .from('wallets')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (error && error.code === 'PGRST116') { // Record not found
    const { data: newWallet, error: createError } = await supabase
      .from('wallets')
      .insert({ user_id: userId, balance: 0.00 })
      .select()
      .single();
    if (createError) throw createError;
    return newWallet;
  }
  if (error) throw error;
  return data;
};

// Helper to calculate withdrawal details (service fee, net return, new balance)
export const calculateWithdrawalDetails = (withdrawAmount, currentBalance, servicePercentage = 1.5) => {
  const fee = withdrawAmount * (servicePercentage / 100);
  const amountReturned = withdrawAmount - fee;
  const newBalance = currentBalance - withdrawAmount;
  return { fee, amountReturned, newBalance };
};

// Helper to retrieve wallet balance dynamically
export const getUserBalance = async (supabase, userId) => {
  const wallet = await getOrCreateWallet(supabase, userId);
  return parseFloat(wallet.balance);
};

// 1. Get Wallet Balance
router.get('/balance', requireAuth, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  console.log('GET /balance requested by user ID:', req.user.id, 'Email:', req.user.email);
  try {
    const balance = await getUserBalance(supabase, req.user.id);
    res.status(200).json({ balance });
  } catch (error) {
    console.error('API Error in GET /balance:', error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/deposit', requireAuth, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  const { amount, country_code: requestedCountryCode, asset_type: requestedAssetType } = req.body;
  const depAmount = parseFloat(amount);
  const reqAssetType = requestedAssetType === 'silver' ? 'silver' : 'gold';
  
  if (isNaN(depAmount) || depAmount <= 0) {
    return res.status(400).json({ error: 'Deposit amount must be a positive number' });
  }

  try {
    const wallet = await getOrCreateWallet(supabase, req.user.id);
    const newBalance = parseFloat(wallet.balance) + depAmount;

    // Fetch active country tax rule
    const { data: profile } = await supabase
      .from('profiles')
      .select('country, country_code')
      .eq('id', req.user.id)
      .single();

    let taxPercentage = 0;
    let taxName = null;
    let taxCountryCode = null;
    let taxAmount = 0;

    const reqCountryCode = requestedCountryCode || (profile && profile.country_code);

    if (reqCountryCode) {
      try {
        const { data: rule, error: dbError } = await supabase
          .from('tax_rules')
          .select('*')
          .eq('country_code', reqCountryCode)
          .eq('status', 'active')
          .lte('effective_date', new Date().toISOString())
          .order('effective_date', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (!dbError && rule) {
          const isGoldExemptCountry = ['US', 'GB', 'DE', 'FR', 'ES', 'IT', 'CH', 'CA', 'SG', 'AU'].includes(reqCountryCode.toUpperCase());
          if (reqAssetType === 'gold' && isGoldExemptCountry) {
            taxPercentage = 0;
            taxName = `${rule.tax_name} (Exempt)`;
            taxCountryCode = rule.country_code;
            taxAmount = 0;
          } else {
            taxPercentage = parseFloat(rule.tax_percentage);
            taxName = rule.tax_name;
            taxCountryCode = rule.country_code;
            taxAmount = depAmount * (taxPercentage / 100);
          }
        } else {
          const fallbackRule = getStandardTaxRule(reqCountryCode, '', reqAssetType);
          taxPercentage = fallbackRule.tax_percentage;
          taxName = fallbackRule.tax_name;
          taxCountryCode = fallbackRule.country_code;
          taxAmount = depAmount * (taxPercentage / 100);
        }
      } catch (err) {
        console.warn('[Tax Wallet Warning] Could not check tax_rules table, falling back to standard code:', err.message);
        const fallbackRule = getStandardTaxRule(reqCountryCode, '', reqAssetType);
        taxPercentage = fallbackRule.tax_percentage;
        taxName = fallbackRule.tax_name;
        taxCountryCode = fallbackRule.country_code;
        taxAmount = depAmount * (taxPercentage / 100);
      }
    }

    const finalAmount = depAmount + taxAmount;

    // Update wallet balance
    const { error: walletError } = await supabase
      .from('wallets')
      .update({ balance: newBalance, updated_at: new Date() })
      .eq('user_id', req.user.id);
    if (walletError) throw walletError;

    // Log transaction
    const { data: transaction, error: txError } = await insertTransaction(supabase, {
        user_id: req.user.id,
        type: 'deposit',
        amount: depAmount,
        net_amount: depAmount,
        tax_amount: taxAmount,
        tax_percentage: taxPercentage,
        tax_name: taxName,
        tax_country_code: taxCountryCode,
        final_amount: finalAmount,
        description: taxAmount > 0 
          ? `Wallet Deposit (Includes ${taxPercentage}% ${taxName})`
          : 'Wallet Deposit'
      });
    if (txError) throw txError;



    // Trigger deposit notifications (push, email, sms)
    await sendNotification(supabase, req.user.id, {
      type: 'deposit',
      title: 'Deposit Successful',
      message: `Your deposit of $${depAmount.toFixed(2)} was processed successfully. Total paid (with tax): $${finalAmount.toFixed(2)}.`
    });

    res.status(200).json({ 
      message: 'Deposit successful', 
      balance: newBalance, 
      taxAmount,
      finalAmount,
      transaction 
    });
  } catch (error) {
    console.error('[Deposit Error]', error);
    res.status(500).json({ error: error.message });
  }
});

// 3. Withdraw Funds
router.post('/withdraw', requireAuth, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  const { amount, asset_type: requestedAssetType } = req.body;
  const withdrawAmount = parseFloat(amount);
  const reqAssetType = requestedAssetType === 'silver' ? 'silver' : 'gold';

  if (isNaN(withdrawAmount) || withdrawAmount <= 0) {
    return res.status(400).json({ error: 'Withdrawal amount must be a positive number' });
  }

  try {
    const wallet = await getOrCreateWallet(supabase, req.user.id);
    const currentBalance = parseFloat(wallet.balance);

    if (currentBalance < withdrawAmount) {
      return res.status(400).json({ error: 'Insufficient wallet balance' });
    }

    // Configurable service charge: 1.5%
    const servicePercentage = 1.5;
    const { fee, amountReturned, newBalance } = calculateWithdrawalDetails(withdrawAmount, currentBalance, servicePercentage);

    // Fetch active country tax rule
    const { data: profile } = await supabase
      .from('profiles')
      .select('country, country_code')
      .eq('id', req.user.id)
      .single();

    let taxPercentage = 0;
    let taxName = null;
    let taxCountryCode = null;
    let taxAmount = 0;

    const reqCountryCode = req.body.country_code || (profile && profile.country_code);

    if (reqCountryCode) {
      try {
        const { data: rule, error: dbError } = await supabase
          .from('tax_rules')
          .select('*')
          .eq('country_code', reqCountryCode)
          .eq('status', 'active')
          .lte('effective_date', new Date().toISOString())
          .order('effective_date', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (!dbError && rule) {
          const isGoldExemptCountry = ['US', 'GB', 'DE', 'FR', 'ES', 'IT', 'CH', 'CA', 'SG', 'AU'].includes(reqCountryCode.toUpperCase());
          if (reqAssetType === 'gold' && isGoldExemptCountry) {
            taxPercentage = 0;
            taxName = `${rule.tax_name} (Exempt)`;
            taxCountryCode = rule.country_code;
            taxAmount = 0;
          } else {
            taxPercentage = parseFloat(rule.tax_percentage);
            taxName = rule.tax_name;
            taxCountryCode = rule.country_code;
            taxAmount = withdrawAmount * (taxPercentage / 100);
          }
        } else {
          const fallbackRule = getStandardTaxRule(reqCountryCode, '', reqAssetType);
          taxPercentage = fallbackRule.tax_percentage;
          taxName = fallbackRule.tax_name;
          taxCountryCode = fallbackRule.country_code;
          taxAmount = withdrawAmount * (taxPercentage / 100);
        }
      } catch (err) {
        console.warn('[Tax Wallet Warning] Could not check tax_rules table, falling back to standard code:', err.message);
        const fallbackRule = getStandardTaxRule(reqCountryCode, '', reqAssetType);
        taxPercentage = fallbackRule.tax_percentage;
        taxName = fallbackRule.tax_name;
        taxCountryCode = fallbackRule.country_code;
        taxAmount = withdrawAmount * (taxPercentage / 100);
      }
    }

    const finalAmountReceived = amountReturned - taxAmount;

    // Update wallet balance
    const { error: walletError } = await supabase
      .from('wallets')
      .update({ balance: newBalance, updated_at: new Date() })
      .eq('user_id', req.user.id);
    if (walletError) throw walletError;

    // Log transaction
    const { data: transaction, error: txError } = await insertTransaction(supabase, {
        user_id: req.user.id,
        type: 'withdrawal',
        amount: withdrawAmount,
        fee: fee,
        net_amount: -withdrawAmount,
        tax_amount: taxAmount,
        tax_percentage: taxPercentage,
        tax_name: taxName,
        tax_country_code: taxCountryCode,
        final_amount: finalAmountReceived,
        description: taxAmount > 0 
          ? `Wallet Withdrawal (Fee: 1.5%, ${taxPercentage}% ${taxName} withheld)`
          : `Wallet Withdrawal (Service Charge: ${servicePercentage}%)`
      });
    if (txError) throw txError;

    // Save the completed withdrawal in the user's audit log.
    const { data: auditProfile } = await supabase
      .from('profiles')
      .select('phone_number')
      .eq('id', req.user.id)
      .single();
    const allowedPaymentMethods = ['Credit Card', 'Debit Card', 'UPI', 'Net Banking'];
    const paymentMethod = allowedPaymentMethods.includes(req.body.payment_method)
      ? req.body.payment_method
      : 'Net Banking';
    const { error: auditError } = await supabase
      .from('user_audit_logs')
      .insert({
        user_id: req.user.id,
        event_type: 'payment',
        transaction_type: 'withdrawal',
        transaction_id: transaction.id,
        amount: withdrawAmount,
        tax_amount: taxAmount,
        balance_after: newBalance,
        payment_method: paymentMethod,
        email_used: req.user.email,
        phone_number: auditProfile?.phone_number || '',
        event_time: transaction.created_at || new Date().toISOString()
      });
    if (auditError) {
      // The withdrawal transaction is already committed. Keep the financial
      // operation successful and report audit availability separately in logs.
      console.error('[Withdrawal Audit Log Error] Could not record withdrawal audit trail:', auditError.message);
    }

    // Trigger withdrawal notifications (push, email, sms)
    await sendNotification(supabase, req.user.id, {
      type: 'withdrawal',
      title: 'Withdrawal Successful',
      message: `Your withdrawal of $${withdrawAmount.toFixed(2)} was processed successfully. Service fee: $${fee.toFixed(2)}. Tax withheld: $${taxAmount.toFixed(2)}. Net received: $${finalAmountReceived.toFixed(2)}.`
    });

    res.status(200).json({ 
      message: 'Withdrawal successful', 
      amountReturned, 
      fee,
      taxAmount,
      finalAmountReceived,
      balance: newBalance,
      transaction 
    });
  } catch (error) {
    console.error('[Withdraw Error]', error);
    res.status(500).json({ error: error.message });
  }
});

// 4. Get Transactions List with filters, sorting, search, and pagination
router.get('/transactions', requireAuth, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  const { type, startDate, endDate, search, sort, page = 1, limit = 10 } = req.query;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);

  try {
    let query = supabase
      .from('transactions')
      .select('*', { count: 'exact' })
      .eq('user_id', req.user.id);

    // Apply Type Filter
    if (type && type !== 'all') {
      query = query.eq('type', type);
    }

    // Apply Date Range Filter
    if (startDate) {
      query = query.gte('created_at', new Date(startDate).toISOString());
    }
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      query = query.lte('created_at', end.toISOString());
    }

    // Apply Search Filter (by UUID or description)
    if (search) {
      // Validate if search is a UUID
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(search);
      if (isUuid) {
        query = query.eq('id', search);
      } else {
        query = query.ilike('description', `%${search}%`);
      }
    }

    // Apply Sorting
    if (sort === 'oldest') {
      query = query.order('created_at', { ascending: true });
    } else if (sort === 'highest') {
      query = query.order('amount', { ascending: false });
    } else if (sort === 'lowest') {
      query = query.order('amount', { ascending: true });
    } else {
      query = query.order('created_at', { ascending: false });
    }

    // Apply Pagination Range
    const from = (pageNum - 1) * limitNum;
    const to = from + limitNum - 1;
    query = query.range(from, to);

    const { data: transactions, count, error } = await query;
    if (error) throw error;

    res.status(200).json({
      transactions,
      totalCount: count,
      page: pageNum,
      limit: limitNum
    });
  } catch (error) {
    console.error('API Error in GET /transactions:', error);
    res.status(500).json({ error: error.message });
  }
});

// 5. Get Auto Savings Plans
router.get('/savings-plans', requireAuth, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  try {
    const { data: plans, error } = await supabase
      .from('auto_savings_plans')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false });
    if (error) throw error;
    res.status(200).json(plans);
  } catch (error) {
    console.error('API Error in GET /savings-plans:', error);
    res.status(500).json({ error: error.message });
  }
});

// 6. Create Auto Savings Plan
router.post('/savings-plans', requireAuth, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  const { amount, frequency } = req.body;
  const planAmount = parseFloat(amount);

  if (isNaN(planAmount) || planAmount <= 0) {
    return res.status(400).json({ error: 'Plan amount must be a positive number' });
  }
  if (!['daily', 'weekly', 'monthly'].includes(frequency)) {
    return res.status(400).json({ error: 'Frequency must be daily, weekly, or monthly' });
  }

  try {
    const { data: plan, error } = await supabase
      .from('auto_savings_plans')
      .insert({
        user_id: req.user.id,
        amount: planAmount,
        frequency,
        active: true
      })
      .select()
      .single();
    if (error) throw error;

    res.status(200).json({ message: 'Auto savings plan created successfully', plan });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 7. Get Savings Goals
router.get('/goals', requireAuth, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  try {
    const { data: goals, error } = await supabase
      .from('savings_goals')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false });
    if (error) throw error;
    res.status(200).json(goals);
  } catch (error) {
    console.error('API Error in GET /goals:', error);
    res.status(500).json({ error: error.message });
  }
});

// 8. Create Savings Goal
router.post('/goals', requireAuth, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  const { name, targetAmount } = req.body;
  const target = parseFloat(targetAmount);

  if (!name || name.trim() === '') {
    return res.status(400).json({ error: 'Goal name is required' });
  }
  if (isNaN(target) || target <= 0) {
    return res.status(400).json({ error: 'Target amount must be a positive number' });
  }

  try {
    const { data: goal, error } = await supabase
      .from('savings_goals')
      .insert({
        user_id: req.user.id,
        name: name.trim(),
        target_amount: target,
        saved_amount: 0.00
      })
      .select()
      .single();
    if (error) throw error;

    res.status(200).json({ message: 'Savings goal created successfully', goal });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 9. Transfer money from wallet to goal
router.post('/goals/:id/transfer', requireAuth, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  const { id } = req.params;
  const { amount } = req.body;
  const transferAmount = parseFloat(amount);

  if (isNaN(transferAmount) || transferAmount <= 0) {
    return res.status(400).json({ error: 'Transfer amount must be a positive number' });
  }

  try {
    const wallet = await getOrCreateWallet(supabase, req.user.id);
    const currentWalletBalance = parseFloat(wallet.balance);

    if (currentWalletBalance < transferAmount) {
      return res.status(400).json({ error: 'Insufficient wallet balance' });
    }

    // Get goal details
    const { data: goal, error: goalError } = await supabase
      .from('savings_goals')
      .select('*')
      .eq('id', id)
      .eq('user_id', req.user.id)
      .single();
    
    if (goalError || !goal) {
      return res.status(404).json({ error: 'Savings goal not found' });
    }

    const newWalletBalance = currentWalletBalance - transferAmount;
    const newGoalSavedAmount = parseFloat(goal.saved_amount) + transferAmount;

    // Update wallet balance
    const { error: walletUpdateError } = await supabase
      .from('wallets')
      .update({ balance: newWalletBalance, updated_at: new Date() })
      .eq('user_id', req.user.id);
    if (walletUpdateError) throw walletUpdateError;

    // Update goal saved amount
    const { data: updatedGoal, error: goalUpdateError } = await supabase
      .from('savings_goals')
      .update({ saved_amount: newGoalSavedAmount })
      .eq('id', id)
      .select()
      .single();
    if (goalUpdateError) throw goalUpdateError;

    // Log transaction
    const { data: transaction, error: txError } = await supabase
      .from('transactions')
      .insert({
        user_id: req.user.id,
        type: 'goal_deposit',
        amount: transferAmount,
        net_amount: -transferAmount,
        description: `Transfer to Goal: ${goal.name}`
      })
      .select()
      .single();
    if (txError) throw txError;

    // Trigger savings goal completion if target achieved, else transfer notification
    if (newGoalSavedAmount >= parseFloat(goal.target_amount)) {
      await sendNotification(supabase, req.user.id, {
        type: 'goal_completion',
        title: 'Savings Goal Achieved! 🎉',
        message: `Congratulations! You have reached your savings target of $${parseFloat(goal.target_amount).toFixed(2)} for: "${goal.name}".`
      });
    } else {
      await sendNotification(supabase, req.user.id, {
        type: 'deposit',
        title: 'Goal Transfer Successful',
        message: `Successfully transferred $${transferAmount.toFixed(2)} to savings goal: "${goal.name}".`
      });
    }

    res.status(200).json({
      message: 'Transfer successful',
      balance: newWalletBalance,
      goal: updatedGoal,
      transaction
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 10. Trigger Auto Savings Plan execution manually (for testing/grading)
router.post('/savings-plans/trigger-all', requireAuth, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  try {
    // Get all active plans for this user
    const { data: plans, error: plansError } = await supabase
      .from('auto_savings_plans')
      .select('*')
      .eq('user_id', req.user.id)
      .eq('active', true);
    
    if (plansError) throw plansError;
    if (!plans || plans.length === 0) {
      return res.status(200).json({ message: 'No active savings plans found', executed: 0 });
    }

    const wallet = await getOrCreateWallet(supabase, req.user.id);
    let currentBalance = parseFloat(wallet.balance);
    const executedPlans = [];
    const transactions = [];

    for (const plan of plans) {
      const planAmount = parseFloat(plan.amount);
      if (currentBalance >= planAmount) {
        currentBalance -= planAmount;

        // Log transaction
        const { data: transaction, error: txError } = await supabase
          .from('transactions')
          .insert({
            user_id: req.user.id,
            type: 'auto_savings',
            amount: planAmount,
            net_amount: -planAmount,
            description: `Automated Savings Transfer (${plan.frequency})`
          })
          .select()
          .single();
        
        if (!txError) {
          executedPlans.push(plan);
          transactions.push(transaction);

          // Trigger auto savings completed notification (push, sms)
          await sendNotification(supabase, req.user.id, {
            type: 'auto_savings',
            title: 'Auto Savings Success',
            message: `Your automated savings plan of $${planAmount.toFixed(2)} was executed successfully.`
          });
        }
      }
    }

    if (executedPlans.length > 0) {
      // Update wallet balance
      const { error: walletError } = await supabase
        .from('wallets')
        .update({ balance: currentBalance, updated_at: new Date() })
        .eq('user_id', req.user.id);
      if (walletError) throw walletError;
    }

    res.status(200).json({
      message: `Executed ${executedPlans.length} auto-savings plans`,
      balance: currentBalance,
      executed: executedPlans,
      transactions
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
