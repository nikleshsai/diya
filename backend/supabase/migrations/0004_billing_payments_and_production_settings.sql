-- Diya Boutique — Additive Migration 0004:
-- Production capacity/working-day settings, order idempotency, and payment records.

CREATE TABLE IF NOT EXISTS public.production_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  daily_capacity INTEGER NOT NULL DEFAULT 3 CHECK (daily_capacity >= 1 AND daily_capacity <= 50),
  working_days INTEGER[] NOT NULL DEFAULT ARRAY[1, 2, 3, 4, 5, 6], -- 0=Sun..6=Sat
  holiday_dates DATE[] NOT NULL DEFAULT ARRAY[]::DATE[],
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.production_settings (id, daily_capacity, working_days, holiday_dates)
VALUES (1, 3, ARRAY[1, 2, 3, 4, 5, 6], ARRAY[]::DATE[])
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.production_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS production_settings_public_read ON public.production_settings;
CREATE POLICY production_settings_public_read ON public.production_settings
  FOR SELECT TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS production_settings_admin_write ON public.production_settings;
CREATE POLICY production_settings_admin_write ON public.production_settings
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- Payment records for partial & full invoice payments
CREATE TABLE IF NOT EXISTS public.payment_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE RESTRICT,
  amount_inr NUMERIC(10, 2) NOT NULL CHECK (amount_inr > 0),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('cash', 'upi', 'card', 'bank_transfer')),
  reference_number TEXT,
  notes TEXT,
  recorded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payment_records_invoice_id ON public.payment_records(invoice_id);

ALTER TABLE public.payment_records ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS payment_records_admin_all ON public.payment_records;
CREATE POLICY payment_records_admin_all ON public.payment_records
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- Optional idempotency key on orders to prevent duplicate submissions
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS idempotency_key TEXT UNIQUE;

-- Grants for new tables
GRANT SELECT ON public.production_settings TO anon, authenticated;
GRANT ALL PRIVILEGES ON public.production_settings, public.payment_records TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payment_records TO authenticated;
