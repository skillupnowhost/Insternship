import express from 'express';
import { getSupabaseClient } from '../utils/supabase.js';
import { requireAdmin, requireAuth } from '../utils/auth.js';
import { getStandardTaxRule } from '../services/defaultTaxRules.js';

const router = express.Router();

// 1. Get active tax rules for users
router.get('/rules', requireAuth, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  try {
    const { data, error } = await supabase
      .from('tax_rules')
      .select('*')
      .eq('status', 'active')
      .order('country', { ascending: true });
      
    if (error) throw error;
    res.status(200).json(data || []);
  } catch (error) {
    console.warn('[Tax Route Warning] public.tax_rules table not created yet. Gracefully returning empty array.');
    res.status(200).json([]);
  }
});

// 2. Admin: Get all tax rules
router.get('/admin/rules', requireAdmin, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  try {
    const { data, error } = await supabase
      .from('tax_rules')
      .select('*')
      .order('created_at', { ascending: false });
      
    if (error) throw error;
    res.status(200).json(data || []);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Admin: Create a new country tax rule
router.post('/admin/rules', requireAdmin, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  const { country, country_code, tax_name, tax_percentage, effective_date, status } = req.body;

  if (!country || !country_code || !tax_name || tax_percentage === undefined) {
    return res.status(400).json({ error: 'Missing required parameters: country, country_code, tax_name, tax_percentage' });
  }

  try {
    const { data, error } = await supabase
      .from('tax_rules')
      .insert({
        country,
        country_code: country_code.toUpperCase(),
        tax_name,
        tax_percentage: parseFloat(tax_percentage),
        effective_date: effective_date || new Date().toISOString(),
        status: status || 'active',
        created_by: req.user.id
      })
      .select()
      .single();

    if (error) throw error;
    res.status(200).json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 4. Admin: Update tax rule
router.put('/admin/rules/:id', requireAdmin, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  const { id } = req.params;
  const { country, country_code, tax_name, tax_percentage, effective_date, status } = req.body;

  try {
    const { data, error } = await supabase
      .from('tax_rules')
      .update({
        country,
        country_code: country_code ? country_code.toUpperCase() : undefined,
        tax_name,
        tax_percentage: tax_percentage !== undefined ? parseFloat(tax_percentage) : undefined,
        effective_date,
        status,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    res.status(200).json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 5. Admin: Get tax config audit trail history
router.get('/admin/history', requireAdmin, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  try {
    const { data, error } = await supabase
      .from('tax_rules_history')
      .select('*')
      .order('changed_at', { ascending: false });

    if (error) throw error;
    res.status(200).json(data || []);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 6. Calculate real-time tax
router.post('/calculate', requireAuth, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  const { amount, country_code, asset_type } = req.body;

  if (amount === undefined || !country_code || !asset_type) {
    return res.status(400).json({ error: 'Missing required parameters: amount, country_code, asset_type' });
  }

  const depAmount = parseFloat(amount) || 0;
  let taxPercentage = 0;
  let taxName = 'VAT/GST';

  try {
    const { data: rule, error: dbError } = await supabase
      .from('tax_rules')
      .select('*')
      .eq('country_code', country_code)
      .eq('status', 'active')
      .lte('effective_date', new Date().toISOString())
      .order('effective_date', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!dbError && rule) {
      const isGoldExemptCountry = ['US', 'GB', 'DE', 'FR', 'ES', 'IT', 'CH', 'CA', 'SG', 'AU'].includes(country_code.toUpperCase());
      if (asset_type === 'gold' && isGoldExemptCountry) {
        taxPercentage = 0;
        taxName = `${rule.tax_name} (Exempt)`;
      } else {
        taxPercentage = parseFloat(rule.tax_percentage);
        taxName = rule.tax_name;
      }
    } else {
      const fallbackRule = getStandardTaxRule(country_code, '', asset_type);
      taxPercentage = fallbackRule.tax_percentage;
      taxName = fallbackRule.tax_name;
    }

    const taxAmount = depAmount * (taxPercentage / 100);
    const totalAmount = depAmount + taxAmount;

    res.status(200).json({
      tax_percentage: taxPercentage,
      tax_name: taxName,
      tax_amount: taxAmount,
      total_amount: totalAmount,
      country_code
    });
  } catch (error) {
    // Graceful fallback to default tax rule in case of table absence or connection issues
    console.warn('[Tax Route Warning] Error fetching tax_rules from DB. Using fallback:', error.message);
    const fallbackRule = getStandardTaxRule(country_code, '', asset_type);
    const taxPercentage = fallbackRule.tax_percentage;
    const taxAmount = depAmount * (taxPercentage / 100);
    const totalAmount = depAmount + taxAmount;

    res.status(200).json({
      tax_percentage: taxPercentage,
      tax_name: fallbackRule.tax_name,
      tax_amount: taxAmount,
      total_amount: totalAmount,
      country_code,
      note: 'Database rules unavailable. Using standard global fallback.'
    });
  }
});

export default router;
