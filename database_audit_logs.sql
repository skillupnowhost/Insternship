-- 1. Create public.login_logs Table
CREATE TABLE IF NOT EXISTS public.login_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    phone_number TEXT,
    login_timestamp TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Enable RLS for login_logs
ALTER TABLE public.login_logs ENABLE ROW LEVEL SECURITY;

-- Policies for login_logs
DROP POLICY IF EXISTS "Users can view own login logs" ON public.login_logs;
DROP POLICY IF EXISTS "Admins can view all login logs" ON public.login_logs;
DROP POLICY IF EXISTS "Anyone authenticated can insert login logs" ON public.login_logs;

CREATE POLICY "Users can view own login logs" ON public.login_logs
    FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all login logs" ON public.login_logs
    FOR SELECT TO authenticated USING (public.is_admin());

CREATE POLICY "Anyone authenticated can insert login logs" ON public.login_logs
    FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);


-- 2. Create public.payment_audit_logs Table
CREATE TABLE IF NOT EXISTS public.payment_audit_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    transaction_id TEXT NOT NULL,
    amount NUMERIC(15, 2) NOT NULL,
    tax_amount NUMERIC(15, 2) DEFAULT 0.00,
    tax_name TEXT,
    payment_method TEXT NOT NULL CHECK (payment_method IN ('Direct Deposit', 'GPay', 'Net Banking', 'Debit Card', 'Credit Card')),
    payment_reference TEXT NOT NULL,
    email_paid TEXT NOT NULL,
    phone_accessed TEXT,
    payment_proof TEXT, -- Receipt URL or reference number
    payment_timestamp TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()),
    investment_time_date TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Enable RLS for payment_audit_logs
ALTER TABLE public.payment_audit_logs ENABLE ROW LEVEL SECURITY;

-- Policies for payment_audit_logs
DROP POLICY IF EXISTS "Users can view own payment audit logs" ON public.payment_audit_logs;
DROP POLICY IF EXISTS "Admins can view all payment audit logs" ON public.payment_audit_logs;
DROP POLICY IF EXISTS "Anyone authenticated can insert payment audit logs" ON public.payment_audit_logs;

CREATE POLICY "Users can view own payment audit logs" ON public.payment_audit_logs
    FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all payment audit logs" ON public.payment_audit_logs
    FOR SELECT TO authenticated USING (public.is_admin());

CREATE POLICY "Anyone authenticated can insert payment audit logs" ON public.payment_audit_logs
    FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
