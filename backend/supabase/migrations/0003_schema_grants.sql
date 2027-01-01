-- Diya Boutique — Phase 1/2: Explicit PostgreSQL schema & table grants
-- Keeps all RLS policies active while ensuring service_role and API roles have table privileges.

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- Public storefront read privileges (enforced by RLS policies)
GRANT SELECT ON public.collections, public.designs, public.colors TO anon, authenticated;

-- Authenticated admin API privileges (enforced by RLS is_active_admin() policies)
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
