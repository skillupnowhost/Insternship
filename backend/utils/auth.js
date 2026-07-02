import { supabase, getSupabaseClient } from './supabase.js';

export const requireAuth = async (req, res, next) => {
  const token = req.cookies.access_token || req.headers.authorization?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'Unauthorized: No token provided' });
  }

  try {
    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) {
      return res.status(401).json({ error: 'Unauthorized: Invalid session or token' });
    }

    const requestScopedSupabase = getSupabaseClient(token);

    // Verify active status
    const { data: profile } = await requestScopedSupabase
      .from('profiles')
      .select('is_active')
      .eq('id', user.id)
      .single();

    if (profile && profile.is_active === false) {
      return res.status(403).json({ error: 'Forbidden: Your account has been deactivated' });
    }

    req.user = user;
    req.token = token;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Unauthorized: Authentication failed', details: err.message });
  }
};

export const requireAdmin = async (req, res, next) => {
  await requireAuth(req, res, async () => {
    try {
      const requestScopedSupabase = getSupabaseClient(req.token);
      const { data: profile, error } = await requestScopedSupabase
        .from('profiles')
        .select('is_admin')
        .eq('id', req.user.id)
        .single();

      if (error || !profile || !profile.is_admin) {
        return res.status(403).json({ error: 'Forbidden: Administrator privileges required' });
      }
      next();
    } catch (err) {
      return res.status(500).json({ error: 'Internal Server Error checking authorization' });
    }
  });
};
