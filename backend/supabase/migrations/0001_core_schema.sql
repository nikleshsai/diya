-- Diya Boutique — Phase 1: Core PostgreSQL Schema
-- Execute via Supabase SQL / CLI migrations.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 1. ADMIN & ACCESS MANAGEMENT (Identity managed by Supabase auth.users)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.admin_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role_id UUID NOT NULL REFERENCES public.admin_roles(id) ON DELETE RESTRICT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role_id ON public.profiles(role_id);
CREATE INDEX IF NOT EXISTS idx_profiles_is_active ON public.profiles(is_active);

-- ============================================================================
-- 2. COLLECTIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.collections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  range_label TEXT,
  display_order INTEGER NOT NULL DEFAULT 0 CHECK (display_order >= 0),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_collections_status_order
  ON public.collections(status, display_order);

-- ============================================================================
-- 3. AARI DESIGN INVENTORY
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.designs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  design_number TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  collection_id UUID NOT NULL REFERENCES public.collections(id) ON DELETE RESTRICT,
  main_image_url TEXT NOT NULL,
  fabric_mask_url TEXT,
  embroidery_mask_url TEXT,
  minimum_work_duration INTEGER NOT NULL CHECK (minimum_work_duration >= 1 AND minimum_work_duration <= 90),
  price_inr NUMERIC(10, 2) NOT NULL CHECK (price_inr >= 0),
  availability_status TEXT NOT NULL DEFAULT 'available'
    CHECK (availability_status IN ('available', 'paused', 'draft', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_designs_collection_id ON public.designs(collection_id);
CREATE INDEX IF NOT EXISTS idx_designs_availability ON public.designs(availability_status);
CREATE INDEX IF NOT EXISTS idx_designs_design_number ON public.designs(design_number);

-- ============================================================================
-- 4. CENTRAL MASTER COLOUR LIBRARY (NO per-design colour mapping table)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.colors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  hex_code TEXT NOT NULL UNIQUE CHECK (hex_code ~ '^#[0-9A-Fa-f]{6}$'),
  family TEXT NOT NULL CHECK (
    family IN (
      'Red',
      'Pink',
      'Maroon and Wine',
      'Orange and Peach',
      'Yellow and Mustard',
      'Gold and Beige',
      'Green',
      'Teal and Turquoise',
      'Blue',
      'Purple',
      'Brown',
      'Grey and Silver',
      'White and Ivory',
      'Black and Neutrals'
    )
  ),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INTEGER NOT NULL DEFAULT 0 CHECK (display_order >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_colors_active_family_order
  ON public.colors(is_active, family, display_order);

-- ============================================================================
-- 5. CUSTOMERS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  email TEXT,
  address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customers_phone ON public.customers(phone);
CREATE INDEX IF NOT EXISTS idx_customers_email ON public.customers(email);

-- ============================================================================
-- 6. ORDERS & ORDER ITEMS (With historical snapshots)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_reference TEXT NOT NULL UNIQUE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'in_progress', 'completed', 'cancelled')),
  original_amount_inr NUMERIC(10, 2) NOT NULL CHECK (original_amount_inr >= 0),
  adjustment_inr NUMERIC(10, 2) NOT NULL DEFAULT 0,
  final_amount_inr NUMERIC(10, 2) NOT NULL CHECK (final_amount_inr >= 0),
  original_expected_completion_date DATE NOT NULL,
  current_expected_completion_date DATE NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON public.orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_completion_date ON public.orders(current_expected_completion_date);

CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  design_id UUID REFERENCES public.designs(id) ON DELETE SET NULL,
  design_number TEXT NOT NULL,
  design_name TEXT NOT NULL,
  color_id UUID REFERENCES public.colors(id) ON DELETE RESTRICT,
  selected_color_name TEXT NOT NULL,
  selected_color_hex TEXT NOT NULL CHECK (selected_color_hex ~ '^#[0-9A-Fa-f]{6}$'),
  unit_price_inr NUMERIC(10, 2) NOT NULL CHECK (unit_price_inr >= 0),
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 1),
  work_duration_days INTEGER NOT NULL CHECK (work_duration_days >= 1),
  item_subtotal_inr NUMERIC(10, 2) NOT NULL CHECK (item_subtotal_inr >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_design_id ON public.order_items(design_id);
CREATE INDEX IF NOT EXISTS idx_order_items_color_id ON public.order_items(color_id);

-- ============================================================================
-- 7. PRODUCTION MANAGEMENT
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.production_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL UNIQUE REFERENCES public.orders(id) ON DELETE CASCADE,
  scheduled_date DATE NOT NULL,
  work_duration_days INTEGER NOT NULL CHECK (work_duration_days >= 1),
  production_status TEXT NOT NULL DEFAULT 'queued'
    CHECK (production_status IN ('queued', 'in_progress', 'completed', 'on_hold')),
  start_date DATE,
  completion_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_production_schedules_date
  ON public.production_schedules(scheduled_date, production_status);

CREATE TABLE IF NOT EXISTS public.production_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  production_schedule_id UUID NOT NULL REFERENCES public.production_schedules(id) ON DELETE CASCADE,
  previous_status TEXT,
  new_status TEXT NOT NULL,
  notes TEXT,
  changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_prod_history_schedule_id
  ON public.production_status_history(production_schedule_id);

-- ============================================================================
-- 8. CHANGE HISTORY (Orders, Designs, Pricing Adjustments)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.order_change_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  field_name TEXT NOT NULL,
  previous_value TEXT,
  new_value TEXT NOT NULL,
  change_reason TEXT,
  changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_change_history_order_id
  ON public.order_change_history(order_id);

CREATE TABLE IF NOT EXISTS public.design_change_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  design_id UUID NOT NULL REFERENCES public.designs(id) ON DELETE CASCADE,
  field_name TEXT NOT NULL,
  previous_value TEXT,
  new_value TEXT NOT NULL,
  change_reason TEXT,
  changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_design_change_history_design_id
  ON public.design_change_history(design_id);

CREATE TABLE IF NOT EXISTS public.pricing_adjustment_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  previous_amount_inr NUMERIC(10, 2) NOT NULL,
  new_amount_inr NUMERIC(10, 2) NOT NULL,
  adjustment_inr NUMERIC(10, 2) NOT NULL,
  change_reason TEXT,
  changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pricing_adjustment_order_id
  ON public.pricing_adjustment_history(order_id);

-- ============================================================================
-- 9. BILLING (Invoices & Invoice Items)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number TEXT NOT NULL UNIQUE,
  order_id UUID NOT NULL UNIQUE REFERENCES public.orders(id) ON DELETE RESTRICT,
  subtotal_inr NUMERIC(10, 2) NOT NULL CHECK (subtotal_inr >= 0),
  adjustment_inr NUMERIC(10, 2) NOT NULL DEFAULT 0,
  total_amount_inr NUMERIC(10, 2) NOT NULL CHECK (total_amount_inr >= 0),
  payment_status TEXT NOT NULL DEFAULT 'unpaid'
    CHECK (payment_status IN ('unpaid', 'partial', 'paid', 'refunded')),
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.invoice_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 1),
  unit_price_inr NUMERIC(10, 2) NOT NULL CHECK (unit_price_inr >= 0),
  line_total_inr NUMERIC(10, 2) NOT NULL CHECK (line_total_inr >= 0)
);

CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice_id ON public.invoice_items(invoice_id);

-- ============================================================================
-- UPDATED_AT TRIGGERS
-- ============================================================================
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'admin_roles',
    'profiles',
    'collections',
    'designs',
    'colors',
    'customers',
    'orders',
    'production_schedules',
    'invoices'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      tbl,
      tbl
    );
  END LOOP;
END;
$$;
