-- Upgrade existing payment audit logs to keep proof and reference as separate fields.
ALTER TABLE public.payment_audit_logs
    ADD COLUMN IF NOT EXISTS payment_reference TEXT;

UPDATE public.payment_audit_logs
SET payment_reference = COALESCE(
    payment_reference,
    'LEGACY-' || UPPER(SUBSTRING(transaction_id FROM 1 FOR 8))
)
WHERE payment_reference IS NULL;

ALTER TABLE public.payment_audit_logs
    ALTER COLUMN payment_reference SET NOT NULL;

ALTER TABLE public.payment_audit_logs
    DROP CONSTRAINT IF EXISTS payment_audit_logs_payment_method_check;

ALTER TABLE public.payment_audit_logs
    ADD CONSTRAINT payment_audit_logs_payment_method_check
    CHECK (payment_method IN ('Direct Deposit', 'GPay', 'Net Banking', 'Debit Card', 'Credit Card'));
