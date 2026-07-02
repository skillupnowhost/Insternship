-- 1. Create public.notifications Table (for In-App / Push notifications)
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('deposit', 'withdrawal', 'auto_savings', 'goal_completion', 'kyc', 'security', 'system')),
    is_read BOOLEAN DEFAULT FALSE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Enable RLS for notifications
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist to avoid conflicts
DROP POLICY IF EXISTS "Users can view own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can delete own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Admins can manage all notifications" ON public.notifications;

-- Create policies for notifications
CREATE POLICY "Users can view own notifications" ON public.notifications
    FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications" ON public.notifications
    FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own notifications" ON public.notifications
    FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all notifications" ON public.notifications
    FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());


-- 2. Create public.notification_history Table (for Push, Email, and SMS history log)
CREATE TABLE IF NOT EXISTS public.notification_history (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    channel TEXT NOT NULL CHECK (channel IN ('push', 'email', 'sms')),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    recipient TEXT NOT NULL, -- email address or phone number
    status TEXT NOT NULL CHECK (status IN ('delivered', 'failed')),
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Enable RLS for notification_history
ALTER TABLE public.notification_history ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist to avoid conflicts
DROP POLICY IF EXISTS "Users can view own history" ON public.notification_history;
DROP POLICY IF EXISTS "Admins can view all history" ON public.notification_history;

-- Create policies for notification_history
CREATE POLICY "Users can view own history" ON public.notification_history
    FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all history" ON public.notification_history
    FOR SELECT TO authenticated USING (public.is_admin());


-- 3. Create public.system_alerts Table
CREATE TABLE IF NOT EXISTS public.system_alerts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('maintenance', 'security', 'account', 'transaction')),
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Enable RLS for system_alerts
ALTER TABLE public.system_alerts ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist to avoid conflicts
DROP POLICY IF EXISTS "Anyone authenticated can view active alerts" ON public.system_alerts;
DROP POLICY IF EXISTS "Admins can manage system alerts" ON public.system_alerts;

-- Create policies for system_alerts
CREATE POLICY "Anyone authenticated can view active alerts" ON public.system_alerts
    FOR SELECT TO authenticated USING (is_active = true);

CREATE POLICY "Admins can manage system alerts" ON public.system_alerts
    FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());


-- 4. Create public.announcements Table
CREATE TABLE IF NOT EXISTS public.announcements (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Enable RLS for announcements
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist to avoid conflicts
DROP POLICY IF EXISTS "Anyone authenticated can view active announcements" ON public.announcements;
DROP POLICY IF EXISTS "Admins can manage announcements" ON public.announcements;

-- Create policies for announcements
CREATE POLICY "Anyone authenticated can view active announcements" ON public.announcements
    FOR SELECT TO authenticated USING (status = 'active');

CREATE POLICY "Admins can manage announcements" ON public.announcements
    FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());


-- 5. Trigger for automated KYC status changes notification
CREATE OR REPLACE FUNCTION public.handle_kyc_status_change()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.kyc_status IS DISTINCT FROM NEW.kyc_status THEN
    IF NEW.kyc_status = 'verified' THEN
      INSERT INTO public.notifications (user_id, title, message, type)
      VALUES (NEW.id, 'KYC Verification Approved', 'Congratulations! Your identity verification (KYC) has been approved. You now have full access to our elite trading features.', 'kyc');
      
      -- Also insert email simulation trace to history
      INSERT INTO public.notification_history (user_id, channel, title, message, recipient, status)
      VALUES (NEW.id, 'email', 'KYC Verification Approved', 'Congratulations! Your identity verification (KYC) has been approved. You now have full access to our elite features.', COALESCE(NEW.email, 'User'), 'delivered');
    ELSIF NEW.kyc_status = 'rejected' THEN
      INSERT INTO public.notifications (user_id, title, message, type)
      VALUES (NEW.id, 'KYC Verification Rejected', 'Your identity verification (KYC) was rejected. Please review your documents or contact support.', 'kyc');
      
      -- Also insert email simulation trace to history
      INSERT INTO public.notification_history (user_id, channel, title, message, recipient, status)
      VALUES (NEW.id, 'email', 'KYC Verification Rejected', 'Your identity verification (KYC) was rejected. Please review your documents or contact support.', COALESCE(NEW.email, 'User'), 'delivered');
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop trigger if exists
DROP TRIGGER IF EXISTS on_kyc_status_change ON public.profiles;

CREATE TRIGGER on_kyc_status_change
  AFTER UPDATE OF kyc_status ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_kyc_status_change();
