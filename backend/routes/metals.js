import express from 'express';
import { getLatestPrices, fetchMetalPricesFromExternal } from '../services/metalPriceService.js';
import { requireAdmin } from '../utils/auth.js';
import { getSupabaseClient } from '../utils/supabase.js';

const router = express.Router();

// 1. Get Live metal prices (Gold and Silver)
router.get('/prices', async (req, res) => {
  try {
    const prices = await getLatestPrices();
    res.status(200).json(prices);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Trigger manual refresh (Admin only)
router.post('/admin/refresh', requireAdmin, async (req, res) => {
  try {
    const prices = await fetchMetalPricesFromExternal();
    res.status(200).json({ message: 'Prices refreshed successfully', prices });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Get API integration logs (Admin only)
router.get('/admin/logs', requireAdmin, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  try {
    const { data, error } = await supabase
      .from('api_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
      
    if (error) throw error;
    res.status(200).json(data || []);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
