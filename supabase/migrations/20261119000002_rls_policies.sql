-- ==============================================================================
-- DR's Coffee — Migration 2: Row-Level Security (RLS) Policies
-- File: supabase/migrations/20261119000002_rls_policies.sql
-- Description: Enables RLS on all 9 tables and establishes secure access policies.
-- ==============================================================================

-- 1. Enable RLS on all tables
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- 2. categories Policies
-- ------------------------------------------------------------------------------
-- Public can read active categories
CREATE POLICY "Public can view active categories"
    ON public.categories
    FOR SELECT
    TO anon, authenticated
    USING (is_active = true);

-- Admins have full access
CREATE POLICY "Admins have full access to categories"
    ON public.categories
    FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- ------------------------------------------------------------------------------
-- 3. products Policies
-- ------------------------------------------------------------------------------
-- Public can read published products
CREATE POLICY "Public can view published products"
    ON public.products
    FOR SELECT
    TO anon, authenticated
    USING (is_published = true);

-- Admins have full catalog access
CREATE POLICY "Admins have full access to products"
    ON public.products
    FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- ------------------------------------------------------------------------------
-- 4. product_variants Policies
-- ------------------------------------------------------------------------------
-- Public can read available variants belonging to published products
CREATE POLICY "Public can view available variants"
    ON public.product_variants
    FOR SELECT
    TO anon, authenticated
    USING (
        is_available = true 
        AND EXISTS (
            SELECT 1 FROM public.products p 
            WHERE p.id = product_variants.product_id 
              AND p.is_published = true
        )
    );

-- Admins have full access to manage variants and prices
CREATE POLICY "Admins have full access to product variants"
    ON public.product_variants
    FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- ------------------------------------------------------------------------------
-- 5. customers Policies
-- ------------------------------------------------------------------------------
-- Direct public/anon access is blocked. Logged-in customers can read/update their own profile
CREATE POLICY "Customers can view their own profile"
    ON public.customers
    FOR SELECT
    TO authenticated
    USING (auth_user_id = auth.uid());

CREATE POLICY "Customers can update their own profile"
    ON public.customers
    FOR UPDATE
    TO authenticated
    USING (auth_user_id = auth.uid())
    WITH CHECK (auth_user_id = auth.uid());

-- Admins can view and manage customers
CREATE POLICY "Admins can view and manage customers"
    ON public.customers
    FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- ------------------------------------------------------------------------------
-- 6. orders Policies
-- ------------------------------------------------------------------------------
-- Direct public/anon access is completely blocked.
-- Logged in customers can view orders linked to their customer profile
CREATE POLICY "Customers can view their own orders"
    ON public.orders
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.customers c 
            WHERE c.id = orders.customer_id 
              AND c.auth_user_id = auth.uid()
        )
    );

-- Admins have full access to filter, view, and update orders
CREATE POLICY "Admins have full access to orders"
    ON public.orders
    FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- ------------------------------------------------------------------------------
-- 7. order_items Policies
-- ------------------------------------------------------------------------------
-- Customers can view items belonging to their own orders
CREATE POLICY "Customers can view their order items"
    ON public.order_items
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.orders o
            JOIN public.customers c ON c.id = o.customer_id
            WHERE o.id = order_items.order_id
              AND c.auth_user_id = auth.uid()
        )
    );

-- Admins have full access to order items
CREATE POLICY "Admins have full access to order items"
    ON public.order_items
    FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- ------------------------------------------------------------------------------
-- 8. order_status_history Policies
-- ------------------------------------------------------------------------------
-- Customers can view history belonging to their own orders
CREATE POLICY "Customers can view their order status history"
    ON public.order_status_history
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.orders o
            JOIN public.customers c ON c.id = o.customer_id
            WHERE o.id = order_status_history.order_id
              AND c.auth_user_id = auth.uid()
        )
    );

-- Admins have full access to status history
CREATE POLICY "Admins have full access to status history"
    ON public.order_status_history
    FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- ------------------------------------------------------------------------------
-- 9. admin_roles Policies
-- ------------------------------------------------------------------------------
-- Authenticated users can view their own role
CREATE POLICY "Users can view their own admin role"
    ON public.admin_roles
    FOR SELECT
    TO authenticated
    USING (user_id = auth.uid());

-- Super admins have full management over admin roles
CREATE POLICY "Super admins can manage admin roles"
    ON public.admin_roles
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.admin_roles
            WHERE user_id = auth.uid()
              AND role = 'super_admin'
              AND is_active = true
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.admin_roles
            WHERE user_id = auth.uid()
              AND role = 'super_admin'
              AND is_active = true
        )
    );

-- ------------------------------------------------------------------------------
-- 10. contact_messages Policies
-- ------------------------------------------------------------------------------
-- Public cannot read messages directly
-- Admins can view, process, and archive messages
CREATE POLICY "Admins have full access to contact messages"
    ON public.contact_messages
    FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());
