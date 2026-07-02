-- Destructive reset requested: remove every old audit log and start fresh.
DROP TABLE IF EXISTS public.payment_audit_logs CASCADE;
DROP TABLE IF EXISTS public.login_logs CASCADE;
DROP TABLE IF EXISTS public.user_audit_logs CASCADE;

CREATE TABLE public.user_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL CHECK (event_type IN ('login', 'payment')),
    transaction_type TEXT CHECK (transaction_type IN ('deposit', 'withdrawal')),
    login_time TIMESTAMPTZ,
    event_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    payment_method TEXT CHECK (payment_method IN ('Credit Card', 'Debit Card', 'UPI', 'Net Banking', 'Not Recorded')),
    transaction_id UUID REFERENCES public.transactions(id) ON DELETE SET NULL,
    email_used TEXT NOT NULL,
    phone_number TEXT,
    amount NUMERIC(15, 2),
    tax_amount NUMERIC(15, 2) DEFAULT 0,
    balance_after NUMERIC(15, 2),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT login_audit_fields CHECK (
        event_type <> 'login' OR login_time IS NOT NULL
    ),
    CONSTRAINT payment_audit_fields CHECK (
        event_type <> 'payment'
        OR (payment_method IS NOT NULL AND transaction_type IS NOT NULL AND transaction_id IS NOT NULL AND amount IS NOT NULL AND balance_after IS NOT NULL)
    )
);

ALTER TABLE public.user_audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own audit log"
ON public.user_audit_logs FOR SELECT TO authenticated
USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can insert own audit events"
ON public.user_audit_logs FOR INSERT TO authenticated
WITH CHECK ((SELECT auth.uid()) = user_id);

GRANT SELECT, INSERT ON public.user_audit_logs TO authenticated;

CREATE INDEX user_audit_logs_user_time_idx
ON public.user_audit_logs (user_id, event_time DESC);

-- Backfill every historical deposit and withdrawal into the new user audit log.
WITH historical_transactions AS (
    SELECT
        transaction.*,
        SUM(transaction.net_amount) OVER (
            PARTITION BY transaction.user_id
            ORDER BY transaction.created_at, transaction.id
            ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
        ) AS calculated_balance_after
    FROM public.transactions AS transaction
    WHERE transaction.type IN ('deposit', 'withdrawal')
)
INSERT INTO public.user_audit_logs (
    user_id,
    event_type,
    transaction_type,
    event_time,
    payment_method,
    transaction_id,
    email_used,
    phone_number,
    amount,
    tax_amount,
    balance_after
)
SELECT
    transaction.user_id,
    'payment',
    transaction.type,
    transaction.created_at,
    'Not Recorded',
    transaction.id,
    COALESCE(auth_user.email, 'unknown@historical.local'),
    profile.phone_number,
    ABS(transaction.amount),
    0,
    GREATEST(transaction.calculated_balance_after, 0)
FROM historical_transactions AS transaction
JOIN auth.users AS auth_user ON auth_user.id = transaction.user_id
LEFT JOIN public.profiles AS profile ON profile.id = transaction.user_id;
