-- 1. Create public.tax_rules Table
CREATE TABLE IF NOT EXISTS public.tax_rules (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    country TEXT NOT NULL,
    country_code TEXT NOT NULL UNIQUE,
    tax_name TEXT NOT NULL,
    tax_percentage NUMERIC(5, 2) NOT NULL DEFAULT 0.00 CHECK (tax_percentage >= 0),
    effective_date TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()),
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Enable RLS for tax_rules
ALTER TABLE public.tax_rules ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist to avoid conflicts
DROP POLICY IF EXISTS "Anyone authenticated can view active tax rules" ON public.tax_rules;
DROP POLICY IF EXISTS "Admins can manage all tax rules" ON public.tax_rules;

-- Create policies for tax_rules
CREATE POLICY "Anyone authenticated can view active tax rules" ON public.tax_rules
    FOR SELECT TO authenticated USING (status = 'active');

CREATE POLICY "Admins can manage all tax rules" ON public.tax_rules
    FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());


-- 2. Create public.tax_rules_history Table (for Audit logs of tax rules changes)
CREATE TABLE IF NOT EXISTS public.tax_rules_history (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    tax_rule_id UUID,
    country TEXT,
    country_code TEXT,
    tax_name TEXT,
    tax_percentage NUMERIC(5, 2),
    effective_date TIMESTAMP WITH TIME ZONE,
    status TEXT,
    action TEXT NOT NULL, -- 'INSERT', 'UPDATE', 'DELETE'
    changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    changed_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Enable RLS for tax_rules_history
ALTER TABLE public.tax_rules_history ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist to avoid conflicts
DROP POLICY IF EXISTS "Admins can view tax history" ON public.tax_rules_history;

-- Create policies for tax_rules_history
CREATE POLICY "Admins can view tax history" ON public.tax_rules_history
    FOR SELECT TO authenticated USING (public.is_admin());


-- 3. Create Trigger Function for Tax History Logging
CREATE OR REPLACE FUNCTION public.log_tax_rule_history()
RETURNS TRIGGER AS $$
BEGIN
    IF (TG_OP = 'DELETE') THEN
        INSERT INTO public.tax_rules_history(tax_rule_id, country, country_code, tax_name, tax_percentage, effective_date, status, action)
        VALUES(OLD.id, OLD.country, OLD.country_code, OLD.tax_name, OLD.tax_percentage, OLD.effective_date, OLD.status, 'DELETE');
        RETURN OLD;
    ELSIF (TG_OP = 'UPDATE') THEN
        INSERT INTO public.tax_rules_history(tax_rule_id, country, country_code, tax_name, tax_percentage, effective_date, status, action)
        VALUES(NEW.id, NEW.country, NEW.country_code, NEW.tax_name, NEW.tax_percentage, NEW.effective_date, NEW.status, 'UPDATE');
        RETURN NEW;
    ELSIF (TG_OP = 'INSERT') THEN
        INSERT INTO public.tax_rules_history(tax_rule_id, country, country_code, tax_name, tax_percentage, effective_date, status, action)
        VALUES(NEW.id, NEW.country, NEW.country_code, NEW.tax_name, NEW.tax_percentage, NEW.effective_date, NEW.status, 'INSERT');
        RETURN NEW;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop trigger if it exists
DROP TRIGGER IF EXISTS trigger_tax_rules_history ON public.tax_rules;

CREATE TRIGGER trigger_tax_rules_history
  AFTER INSERT OR UPDATE OR DELETE ON public.tax_rules
  FOR EACH ROW EXECUTE FUNCTION public.log_tax_rule_history();


-- 4. Create public.api_logs Table (for tracking live Gold/Silver API calls)
CREATE TABLE IF NOT EXISTS public.api_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    api_name TEXT NOT NULL,
    endpoint TEXT NOT NULL,
    status_code INTEGER,
    request_payload TEXT,
    response_payload TEXT,
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Enable RLS for api_logs
ALTER TABLE public.api_logs ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist to avoid conflicts
DROP POLICY IF EXISTS "Admins can view api logs" ON public.api_logs;

-- Create policies for api_logs
CREATE POLICY "Admins can view api logs" ON public.api_logs
    FOR SELECT TO authenticated USING (public.is_admin());

CREATE POLICY "Anyone can insert api logs" ON public.api_logs
    FOR INSERT WITH CHECK (true);


-- 5. Alter Profiles and Transactions
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS country TEXT DEFAULT 'United States';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS country_code TEXT DEFAULT 'US';

ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS tax_amount NUMERIC(12, 2) DEFAULT 0.00;
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS tax_percentage NUMERIC(5, 2) DEFAULT 0.00;
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS tax_name TEXT;
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS tax_country_code TEXT;
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS final_amount NUMERIC(12, 2) DEFAULT 0.00;

-- Backfill existing transactions so they remain consistent
UPDATE public.transactions SET final_amount = net_amount WHERE final_amount = 0.00 OR final_amount IS NULL;


-- 6. Seed default country tax regulations
INSERT INTO public.tax_rules (country, country_code, tax_name, tax_percentage, status)
VALUES 
    ('United States', 'US', 'Sales Tax', 5.00, 'active'),
    ('India', 'IN', 'GST', 18.00, 'active'),
    ('United Kingdom', 'GB', 'VAT', 20.00, 'active'),
    ('Canada', 'CA', 'HST', 13.00, 'active'),
    ('United Arab Emirates', 'AE', 'VAT', 5.00, 'active')
ON CONFLICT (country_code) DO NOTHING;
