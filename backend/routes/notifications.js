import express from 'express';
import { getSupabaseClient } from '../utils/supabase.js';
import { requireAuth } from '../utils/auth.js';
import { requireAdmin } from '../utils/auth.js';
import { sendNotification } from '../services/notificationService.js';

const router = express.Router();

// 1. Get In-App Notifications
router.get('/', requireAuth, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  try {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.status(200).json(data || []);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Mark Notification as Read
router.put('/:id/read', requireAuth, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  const { id } = req.params;
  try {
    const { data, error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id)
      .eq('user_id', req.user.id)
      .select();

    if (error) throw error;
    res.status(200).json({ message: 'Notification marked as read', data });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Mark All Notifications as Read
router.put('/read-all', requireAuth, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  try {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', req.user.id);

    if (error) throw error;
    res.status(200).json({ message: 'All notifications marked as read' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 4. Delete Notification
router.delete('/:id', requireAuth, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  const { id } = req.params;
  try {
    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('id', id)
      .eq('user_id', req.user.id);

    if (error) throw error;
    res.status(200).json({ message: 'Notification deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 5. Clear All Notifications
router.delete('/clear-all', requireAuth, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  try {
    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('user_id', req.user.id);

    if (error) throw error;
    res.status(200).json({ message: 'All notifications cleared successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 6. Get Notification History (with filters: type, status, channel, date)
router.get('/history', requireAuth, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  const { type, channel, status, date } = req.query;

  try {
    const { data: profile } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', req.user.id)
      .single();

    const isAdmin = profile?.is_admin === true;

    let query = supabase
      .from('notification_history')
      .select('*');

    if (!isAdmin) {
      query = query.eq('user_id', req.user.id);
    }

    if (channel) {
      query = query.eq('channel', channel);
    }
    if (status) {
      query = query.eq('status', status);
    }
    if (type) {
      query = query.ilike('title', `%${type}%`);
    }
    if (date) {
      // Filter by date (e.g. YYYY-MM-DD)
      const startDate = new Date(date);
      const endDate = new Date(date);
      endDate.setDate(endDate.getDate() + 1);
      query = query.gte('created_at', startDate.toISOString()).lt('created_at', endDate.toISOString());
    }

    const { data, error } = await query.order('created_at', { ascending: false });
    if (error) throw error;
    res.status(200).json(data || []);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 7. Clear Notification History
router.delete('/history/clear', requireAuth, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  try {
    const { data: profile } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', req.user.id)
      .single();

    const isAdmin = profile?.is_admin === true;

    let deleteQuery = supabase.from('notification_history').delete();

    if (!isAdmin) {
      deleteQuery = deleteQuery.eq('user_id', req.user.id);
    }

    const { error } = await deleteQuery;
    if (error) throw error;
    res.status(200).json({ message: 'Notification audit logs cleared successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 8. Get Active System Alerts
router.get('/alerts', requireAuth, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  try {
    const { data, error } = await supabase
      .from('system_alerts')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.status(200).json(data || []);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 9. Get Active Announcements
router.get('/announcements', requireAuth, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  try {
    const { data, error } = await supabase
      .from('announcements')
      .select('*')
      .eq('status', 'active')
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.status(200).json(data || []);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ----------------------------------------------------
// Admin Operations
// ----------------------------------------------------

// 10. Admin get all alerts (active or inactive)
router.get('/admin/alerts', requireAdmin, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  try {
    const { data, error } = await supabase
      .from('system_alerts')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    res.status(200).json(data || []);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 11. Create System Alert
router.post('/admin/alerts', requireAdmin, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  const { title, message, category, is_active } = req.body;
  try {
    const { data, error } = await supabase
      .from('system_alerts')
      .insert({ title, message, category, is_active: is_active !== false })
      .select()
      .single();

    if (error) throw error;
    res.status(200).json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 12. Update System Alert
router.put('/admin/alerts/:id', requireAdmin, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  const { id } = req.params;
  const { title, message, category, is_active } = req.body;
  try {
    const { data, error } = await supabase
      .from('system_alerts')
      .update({ title, message, category, is_active })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    res.status(200).json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 13. Delete System Alert
router.delete('/admin/alerts/:id', requireAdmin, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  const { id } = req.params;
  try {
    const { error } = await supabase
      .from('system_alerts')
      .delete()
      .eq('id', id);

    if (error) throw error;
    res.status(200).json({ message: 'System alert deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 14. Admin get all announcements
router.get('/admin/announcements', requireAdmin, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  try {
    const { data, error } = await supabase
      .from('announcements')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    res.status(200).json(data || []);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 15. Create Announcement
router.post('/admin/announcements', requireAdmin, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  const { title, description, status } = req.body;
  try {
    const { data, error } = await supabase
      .from('announcements')
      .insert({ title, description, status: status || 'active' })
      .select()
      .single();

    if (error) throw error;
    res.status(200).json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 16. Update Announcement
router.put('/admin/announcements/:id', requireAdmin, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  const { id } = req.params;
  const { title, description, status } = req.body;
  try {
    const { data, error } = await supabase
      .from('announcements')
      .update({ title, description, status })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    res.status(200).json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 17. Delete Announcement
router.delete('/admin/announcements/:id', requireAdmin, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  const { id } = req.params;
  try {
    const { error } = await supabase
      .from('announcements')
      .delete()
      .eq('id', id);

    if (error) throw error;
    res.status(200).json({ message: 'Announcement deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 18. Send Direct Notification to User (Admin Only)
router.post('/admin/send-direct', requireAdmin, async (req, res) => {
  const supabase = getSupabaseClient(req.token);
  const { userId, title, message, sendEmail, sendSMS } = req.body;

  if (!userId || !title || !message) {
    return res.status(400).json({ error: 'Missing required parameters: userId, title, message' });
  }

  try {
    // Retrieve user's profile to get email/phone
    const { data: profile, error: profErr } = await supabase
      .from('profiles')
      .select('email, phone_number')
      .eq('id', userId)
      .single();

    if (profErr || !profile) {
      return res.status(404).json({ error: 'User profile not found' });
    }

    // Call sendNotification service
    await sendNotification(supabase, userId, {
      type: 'system',
      title,
      message,
      emailRecipient: sendEmail ? profile.email : null,
      smsRecipient: sendSMS ? profile.phone_number : null
    });

    res.status(200).json({ message: 'Direct notification dispatched successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
