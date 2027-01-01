-- Diya Boutique — Phase 1: Row Level Security (RLS) Policies
-- Never disable RLS. Trusted backend operations use service_role or verified admin JWTs.

CREATE OR REPLACE FUNCTION public.is_active_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    INNER JOIN public.admin_roles r ON r.id = p.role_id
    WHERE p.id = auth.uid()
      AND p.is_active = TRUE
  );
$$;

-- Enable RLS on all tables
ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.designs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.colors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.production_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.production_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_change_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.design_change_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing_adjustment_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;

-- Public storefront read-only policies (active catalog & central colours only)
DROP POLICY IF EXISTS collections_public_read ON public.collections;
CREATE POLICY collections_public_read ON public.collections
  FOR SELECT TO anon, authenticated
  USING (status = 'active');

DROP POLICY IF EXISTS designs_public_read ON public.designs;
CREATE POLICY designs_public_read ON public.designs
  FOR SELECT TO anon, authenticated
  USING (availability_status = 'available');

DROP POLICY IF EXISTS colors_public_read ON public.colors;
CREATE POLICY colors_public_read ON public.colors
  FOR SELECT TO anon, authenticated
  USING (is_active = TRUE);

-- Admin profile self-read
DROP POLICY IF EXISTS profiles_self_read ON public.profiles;
CREATE POLICY profiles_self_read ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_active_admin());

-- Active admin management policies
DROP POLICY IF EXISTS admin_roles_admin_all ON public.admin_roles;
CREATE POLICY admin_roles_admin_all ON public.admin_roles
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS collections_admin_all ON public.collections;
CREATE POLICY collections_admin_all ON public.collections
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS designs_admin_all ON public.designs;
CREATE POLICY designs_admin_all ON public.designs
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS colors_admin_all ON public.colors;
CREATE POLICY colors_admin_all ON public.colors
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS customers_admin_all ON public.customers;
CREATE POLICY customers_admin_all ON public.customers
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS orders_admin_all ON public.orders;
CREATE POLICY orders_admin_all ON public.orders
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS order_items_admin_all ON public.order_items;
CREATE POLICY order_items_admin_all ON public.order_items
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS production_schedules_admin_all ON public.production_schedules;
CREATE POLICY production_schedules_admin_all ON public.production_schedules
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS production_status_history_admin_all ON public.production_status_history;
CREATE POLICY production_status_history_admin_all ON public.production_status_history
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS order_change_history_admin_all ON public.order_change_history;
CREATE POLICY order_change_history_admin_all ON public.order_change_history
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS design_change_history_admin_all ON public.design_change_history;
CREATE POLICY design_change_history_admin_all ON public.design_change_history
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS pricing_adjustment_history_admin_all ON public.pricing_adjustment_history;
CREATE POLICY pricing_adjustment_history_admin_all ON public.pricing_adjustment_history
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS invoices_admin_all ON public.invoices;
CREATE POLICY invoices_admin_all ON public.invoices
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS invoice_items_admin_all ON public.invoice_items;
CREATE POLICY invoice_items_admin_all ON public.invoice_items
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());
