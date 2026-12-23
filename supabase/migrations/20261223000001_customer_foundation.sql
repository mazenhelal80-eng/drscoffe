-- ==============================================================================
-- DR's Coffee — Migration 6: Phase 1 Customer Foundation
-- File: supabase/migrations/20261223000001_customer_foundation.sql
-- Description: Additive, idempotent schema for customer registration,
--              welcome 15% coupons (non-stacking, single-use, 30-day expiry),
--              privacy-safe growth/traffic analytics, durable rate limiting,
--              and safe checkout upsert behavior.
--
-- IMPORTANT:
--   - Does NOT modify previous migrations.
--   - Does NOT delete or overwrite existing customer/order data.
--   - Rollback notes are documented at the bottom of this file.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Extend public.customers with registration & consent metadata
-- ------------------------------------------------------------------------------
ALTER TABLE public.customers
    ADD COLUMN IF NOT EXISTS registered_at TIMESTAMPTZ NULL,
    ADD COLUMN IF NOT EXISTS registration_source TEXT NULL,
    ADD COLUMN IF NOT EXISTS marketing_consent BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS marketing_consent_at TIMESTAMPTZ NULL,
    ADD COLUMN IF NOT EXISTS consent_version TEXT NULL,
    ADD COLUMN IF NOT EXISTS phone_verified_at TIMESTAMPTZ NULL,
    ADD COLUMN IF NOT EXISTS identity_token_version INTEGER NOT NULL DEFAULT 1,
    ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ NULL;

CREATE INDEX IF NOT EXISTS idx_customers_registered_at
    ON public.customers (registered_at DESC)
    WHERE registered_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_customers_active
    ON public.customers (created_at DESC)
    WHERE deleted_at IS NULL;

-- ------------------------------------------------------------------------------
-- 2. Extend public.discounts to separate coupon-only offers from auto discounts
-- ------------------------------------------------------------------------------
ALTER TABLE public.discounts
    ADD COLUMN IF NOT EXISTS requires_coupon BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS coupon_kind TEXT NULL
        CHECK (coupon_kind IS NULL OR coupon_kind IN ('welcome', 'campaign'));

CREATE INDEX IF NOT EXISTS idx_discounts_auto_active
    ON public.discounts (is_active, requires_coupon, priority DESC)
    WHERE is_active = true AND requires_coupon = false;

-- Seed canonical 15% welcome offer (idempotent; excluded from auto-apply)
INSERT INTO public.discounts (
    name,
    display_label,
    discount_type,
    discount_value,
    requires_coupon,
    coupon_kind,
    is_active,
    priority
)
SELECT
    'عرض الترحيب - 15%',
    'خصم ترحيبي 15%',
    'percentage',
    15.00,
    true,
    'welcome',
    true,
    0
WHERE NOT EXISTS (
    SELECT 1 FROM public.discounts
    WHERE requires_coupon = true AND coupon_kind = 'welcome'
);

-- ------------------------------------------------------------------------------
-- 3. Create public.coupons (unique codes, lifecycle, one welcome per customer)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.coupons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT NOT NULL UNIQUE,
    customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
    discount_id UUID NULL REFERENCES public.discounts(id) ON DELETE SET NULL,
    kind TEXT NOT NULL DEFAULT 'welcome' CHECK (kind IN ('welcome', 'campaign')),
    discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
    discount_value NUMERIC(10, 2) NOT NULL CHECK (discount_value > 0),
    status TEXT NOT NULL DEFAULT 'issued'
        CHECK (status IN ('issued', 'reserved', 'redeemed', 'expired', 'revoked')),
    issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ NOT NULL,
    reserved_order_id UUID NULL REFERENCES public.orders(id) ON DELETE SET NULL,
    redeemed_order_id UUID NULL REFERENCES public.orders(id) ON DELETE SET NULL,
    redeemed_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_coupon_percentage_bounds
        CHECK (discount_type <> 'percentage' OR discount_value <= 100),
    CONSTRAINT chk_coupon_expiry_after_issue
        CHECK (expires_at > issued_at)
);

-- Permanently enforce at most ONE welcome coupon per customer
CREATE UNIQUE INDEX IF NOT EXISTS uq_coupons_welcome_per_customer
    ON public.coupons (customer_id)
    WHERE kind = 'welcome';

CREATE INDEX IF NOT EXISTS idx_coupons_code ON public.coupons (code);
CREATE INDEX IF NOT EXISTS idx_coupons_customer_status ON public.coupons (customer_id, status);
CREATE INDEX IF NOT EXISTS idx_coupons_status_expiry ON public.coupons (status, expires_at);

DROP TRIGGER IF EXISTS trg_coupons_updated_at ON public.coupons;
CREATE TRIGGER trg_coupons_updated_at
    BEFORE UPDATE ON public.coupons
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
-- No anon/authenticated policies: strictly server-only via service_role.

-- ------------------------------------------------------------------------------
-- 4. Extend public.orders with coupon references and discount snapshots
-- ------------------------------------------------------------------------------
ALTER TABLE public.orders
    ADD COLUMN IF NOT EXISTS coupon_id UUID NULL REFERENCES public.coupons(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS coupon_code_snapshot TEXT NULL,
    ADD COLUMN IF NOT EXISTS coupon_discount_total NUMERIC(10, 2) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS automatic_discount_total NUMERIC(10, 2) NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_orders_coupon_id
    ON public.orders (coupon_id)
    WHERE coupon_id IS NOT NULL;

-- ------------------------------------------------------------------------------
-- 5. Create public.growth_events (privacy-safe first-party analytics)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.growth_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type TEXT NOT NULL CHECK (
        event_type IN (
            'page_view',
            'visit_start',
            'welcome_shown',
            'welcome_dismissed',
            'registration_completed',
            'coupon_copied',
            'coupon_applied',
            'coupon_redeemed'
        )
    ),
    visitor_id TEXT NOT NULL,
    session_id TEXT NOT NULL,
    is_returning_visitor BOOLEAN NOT NULL DEFAULT false,
    customer_id UUID NULL REFERENCES public.customers(id) ON DELETE SET NULL,
    coupon_id UUID NULL REFERENCES public.coupons(id) ON DELETE SET NULL,
    path TEXT NULL,
    referrer_origin TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_growth_events_type_created
    ON public.growth_events (event_type, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_growth_events_visitor_created
    ON public.growth_events (visitor_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_growth_events_session_type
    ON public.growth_events (session_id, event_type);

ALTER TABLE public.growth_events ENABLE ROW LEVEL SECURITY;
-- No anon/authenticated policies: strictly server-only via service_role.

-- ------------------------------------------------------------------------------
-- 6. Create public.rate_limit_buckets & atomic RPC (durable across serverless)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.rate_limit_buckets (
    bucket_key TEXT PRIMARY KEY,
    request_count INTEGER NOT NULL DEFAULT 1,
    reset_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_rate_limit_reset_at
    ON public.rate_limit_buckets (reset_at);

ALTER TABLE public.rate_limit_buckets ENABLE ROW LEVEL SECURITY;
-- No anon/authenticated policies: strictly server-only via service_role.

CREATE OR REPLACE FUNCTION public.consume_rate_limit(
    p_key TEXT,
    p_limit INTEGER,
    p_window_seconds INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_now TIMESTAMPTZ := now();
    v_reset_at TIMESTAMPTZ := v_now + make_interval(secs => GREATEST(1, p_window_seconds));
    v_row RECORD;
BEGIN
    IF p_key IS NULL OR length(trim(p_key)) = 0 THEN
        RAISE EXCEPTION 'Rate limit key is required' USING ERRCODE = '22000';
    END IF;

    INSERT INTO public.rate_limit_buckets (bucket_key, request_count, reset_at, updated_at)
    VALUES (p_key, 1, v_reset_at, v_now)
    ON CONFLICT (bucket_key) DO UPDATE
    SET request_count = CASE
            WHEN public.rate_limit_buckets.reset_at <= v_now THEN 1
            ELSE public.rate_limit_buckets.request_count + 1
        END,
        reset_at = CASE
            WHEN public.rate_limit_buckets.reset_at <= v_now THEN v_reset_at
            ELSE public.rate_limit_buckets.reset_at
        END,
        updated_at = v_now
    RETURNING request_count, reset_at INTO v_row;

    RETURN jsonb_build_object(
        'allowed', v_row.request_count <= p_limit,
        'count', v_row.request_count,
        'remaining', GREATEST(0, p_limit - v_row.request_count),
        'resetSeconds', GREATEST(1, CEIL(EXTRACT(EPOCH FROM (v_row.reset_at - v_now)))::INTEGER)
    );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.consume_rate_limit(TEXT, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_rate_limit(TEXT, INTEGER, INTEGER) TO service_role;

-- ------------------------------------------------------------------------------
-- 7. RPC: register_customer_v1 (idempotent registration + 15% welcome coupon)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.register_customer_v1(
    p_full_name TEXT,
    p_phone TEXT,
    p_address TEXT,
    p_source TEXT,
    p_marketing_consent BOOLEAN,
    p_consent_version TEXT,
    p_coupon_code TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_name TEXT := trim(COALESCE(p_full_name, ''));
    v_phone TEXT := trim(COALESCE(p_phone, ''));
    v_address TEXT := trim(COALESCE(p_address, ''));
    v_source TEXT := COALESCE(NULLIF(trim(p_source), ''), 'register_page');
    v_consent BOOLEAN := COALESCE(p_marketing_consent, false);
    v_consent_ver TEXT := NULLIF(trim(COALESCE(p_consent_version, '')), '');
    v_code TEXT := upper(trim(COALESCE(p_coupon_code, '')));

    v_customer RECORD;
    v_coupon RECORD;
    v_welcome_discount_id UUID;
    v_is_existing_unregistered BOOLEAN := false;
    v_already_registered BOOLEAN := false;
    v_now TIMESTAMPTZ := now();
BEGIN
    IF length(v_name) < 3 OR length(v_name) > 100 THEN
        RAISE EXCEPTION 'INVALID_NAME' USING ERRCODE = '22000';
    END IF;

    IF NOT (v_phone ~ '^01[0125][0-9]{8}$') THEN
        RAISE EXCEPTION 'INVALID_PHONE' USING ERRCODE = '22000';
    END IF;

    IF length(v_address) < 5 OR length(v_address) > 300 THEN
        RAISE EXCEPTION 'INVALID_ADDRESS' USING ERRCODE = '22000';
    END IF;

    IF length(v_code) < 6 THEN
        RAISE EXCEPTION 'INVALID_COUPON_CODE' USING ERRCODE = '22000';
    END IF;

    -- Lock any existing customer row with this phone to avoid race conditions
    SELECT * INTO v_customer
    FROM public.customers
    WHERE phone = v_phone
    FOR UPDATE;

    IF FOUND THEN
        IF v_customer.registered_at IS NOT NULL THEN
            -- Already registered: idempotent! Do not overwrite profile or reissue coupon.
            v_already_registered := true;
        ELSE
            -- Existing customer from past orders registering for the first time
            v_is_existing_unregistered := true;
            UPDATE public.customers
            SET full_name = v_name,
                default_address = v_address,
                registered_at = v_now,
                registration_source = v_source,
                marketing_consent = v_consent,
                marketing_consent_at = CASE WHEN v_consent THEN v_now ELSE marketing_consent_at END,
                consent_version = CASE WHEN v_consent THEN COALESCE(v_consent_ver, 'v1') ELSE consent_version END,
                deleted_at = NULL,
                updated_at = v_now
            WHERE id = v_customer.id
            RETURNING * INTO v_customer;
        END IF;
    ELSE
        -- Brand new customer
        INSERT INTO public.customers (
            phone,
            full_name,
            default_address,
            registered_at,
            registration_source,
            marketing_consent,
            marketing_consent_at,
            consent_version
        )
        VALUES (
            v_phone,
            v_name,
            v_address,
            v_now,
            v_source,
            v_consent,
            CASE WHEN v_consent THEN v_now ELSE NULL END,
            CASE WHEN v_consent THEN COALESCE(v_consent_ver, 'v1') ELSE NULL END
        )
        RETURNING * INTO v_customer;
    END IF;

    -- Fetch or create the single welcome coupon (guaranteed unique by partial index)
    SELECT * INTO v_coupon
    FROM public.coupons
    WHERE customer_id = v_customer.id
      AND kind = 'welcome'
    LIMIT 1;

    IF NOT FOUND THEN
        SELECT id INTO v_welcome_discount_id
        FROM public.discounts
        WHERE requires_coupon = true
          AND coupon_kind = 'welcome'
          AND is_active = true
        ORDER BY created_at ASC
        LIMIT 1;

        INSERT INTO public.coupons (
            code,
            customer_id,
            discount_id,
            kind,
            discount_type,
            discount_value,
            status,
            issued_at,
            expires_at
        )
        VALUES (
            v_code,
            v_customer.id,
            v_welcome_discount_id,
            'welcome',
            'percentage',
            15.00,
            'issued',
            v_now,
            v_now + interval '30 days'
        )
        ON CONFLICT (customer_id) WHERE kind = 'welcome' DO NOTHING
        RETURNING * INTO v_coupon;

        IF NOT FOUND THEN
            SELECT * INTO v_coupon
            FROM public.coupons
            WHERE customer_id = v_customer.id
              AND kind = 'welcome'
            LIMIT 1;
        END IF;
    END IF;

    -- Normalize expired status for response accuracy
    IF v_coupon.status = 'issued' AND v_coupon.expires_at <= v_now THEN
        UPDATE public.coupons
        SET status = 'expired', updated_at = v_now
        WHERE id = v_coupon.id
        RETURNING * INTO v_coupon;
    END IF;

    RETURN jsonb_build_object(
        'customerId', v_customer.id,
        'fullName', v_customer.full_name,
        'identityTokenVersion', v_customer.identity_token_version,
        'registeredAt', v_customer.registered_at,
        'alreadyRegistered', v_already_registered,
        'wasExistingOrderCustomer', v_is_existing_unregistered,
        'coupon', jsonb_build_object(
            'id', v_coupon.id,
            'code', v_coupon.code,
            'kind', v_coupon.kind,
            'discountType', v_coupon.discount_type,
            'discountValue', v_coupon.discount_value,
            'status', v_coupon.status,
            'issuedAt', v_coupon.issued_at,
            'expiresAt', v_coupon.expires_at,
            'redeemedAt', v_coupon.redeemed_at
        )
    );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.register_customer_v1(TEXT, TEXT, TEXT, TEXT, BOOLEAN, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.register_customer_v1(TEXT, TEXT, TEXT, TEXT, BOOLEAN, TEXT, TEXT) TO service_role;

-- ------------------------------------------------------------------------------
-- 8. RPCs for coupon lifecycle on order delivery / completion / cancellation
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.redeem_order_coupon_v1(p_order_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_coupon RECORD;
    v_now TIMESTAMPTZ := now();
BEGIN
    SELECT * INTO v_coupon
    FROM public.coupons
    WHERE reserved_order_id = p_order_id
       OR id = (SELECT coupon_id FROM public.orders WHERE id = p_order_id)
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN false;
    END IF;

    IF v_coupon.status = 'reserved' THEN
        UPDATE public.coupons
        SET status = 'redeemed',
            redeemed_order_id = p_order_id,
            redeemed_at = v_now,
            updated_at = v_now
        WHERE id = v_coupon.id;
        RETURN true;
    END IF;

    RETURN false;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.redeem_order_coupon_v1(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_order_coupon_v1(UUID) TO service_role;

CREATE OR REPLACE FUNCTION public.release_order_coupon_v1(p_order_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_coupon RECORD;
    v_now TIMESTAMPTZ := now();
BEGIN
    SELECT * INTO v_coupon
    FROM public.coupons
    WHERE reserved_order_id = p_order_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN false;
    END IF;

    IF v_coupon.status = 'reserved' THEN
        UPDATE public.coupons
        SET status = CASE WHEN expires_at <= v_now THEN 'expired' ELSE 'issued' END,
            reserved_order_id = NULL,
            updated_at = v_now
        WHERE id = v_coupon.id;
        RETURN true;
    END IF;

    RETURN false;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.release_order_coupon_v1(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.release_order_coupon_v1(UUID) TO service_role;

-- ------------------------------------------------------------------------------
-- 9. Upgrade create_order_v1:
--    - Safe customer upsert (never overwrites registered profile)
--    - Excludes requires_coupon = true from automatic discount resolver
--    - Atomic, non-stacking coupon validation & reservation (FOR UPDATE)
--    - Backward compatible when couponCode is omitted
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_order_v1(
    p_payload JSONB,
    p_tracking_token_hash TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_customer_name TEXT;
    v_customer_phone TEXT;
    v_delivery_address TEXT;
    v_delivery_notes TEXT;
    v_coupon_code_input TEXT;
    v_customer_id UUID;
    v_order_id UUID;
    v_order_number TEXT;

    v_now TIMESTAMPTZ := now();
    v_base_subtotal NUMERIC(10, 2) := 0;
    v_addons_grand_total NUMERIC(10, 2) := 0;
    v_auto_discount_total NUMERIC(10, 2) := 0;
    v_coupon_discount_total NUMERIC(10, 2) := 0;
    v_applied_discount_total NUMERIC(10, 2) := 0;
    v_subtotal NUMERIC(10, 2) := 0;

    v_coupon RECORD;
    v_coupon_applied BOOLEAN := false;
    v_coupon_reason TEXT := NULL;
    v_coupon_id UUID := NULL;
    v_coupon_code_snapshot TEXT := NULL;
    v_coupon_remaining NUMERIC(10, 2) := 0;
    v_item_idx INTEGER := 0;
    v_last_item_idx INTEGER := 0;

    v_item JSONB;
    v_product_id_input TEXT;
    v_variant_key_input TEXT;
    v_variant_id_input TEXT;
    v_grind_pref_input TEXT;
    v_temp_input TEXT;
    v_quantity_input INTEGER;

    v_matched_product RECORD;
    v_matched_variant RECORD;
    v_best_discount RECORD;

    v_orig_price NUMERIC(10, 2);
    v_disc_amount NUMERIC(10, 2);
    v_disc_label TEXT;
    v_addons_unit_total NUMERIC(10, 2);
    v_addons_json JSONB;
    v_final_unit_price NUMERIC(10, 2);
    v_line_total NUMERIC(10, 2);
    v_line_base NUMERIC(10, 2);

    v_items_count INTEGER;
BEGIN
    v_customer_name := trim(p_payload->>'customerName');
    v_customer_phone := trim(p_payload->>'customerPhone');
    v_delivery_address := trim(p_payload->>'deliveryAddress');
    v_delivery_notes := NULLIF(trim(p_payload->>'deliveryNotes'), '');
    v_coupon_code_input := upper(NULLIF(trim(COALESCE(p_payload->>'couponCode', '')), ''));

    IF v_customer_name IS NULL OR length(v_customer_name) < 3 THEN
        RAISE EXCEPTION 'Customer name must be at least 3 characters' USING ERRCODE = '22000';
    END IF;

    IF v_customer_phone IS NULL OR NOT (v_customer_phone ~ '^01[0125][0-9]{8}$') THEN
        RAISE EXCEPTION 'Invalid Egyptian mobile phone number' USING ERRCODE = '22000';
    END IF;

    IF v_delivery_address IS NULL OR length(v_delivery_address) < 5 THEN
        RAISE EXCEPTION 'Delivery address must be at least 5 characters' USING ERRCODE = '22000';
    END IF;

    IF p_tracking_token_hash IS NULL OR length(p_tracking_token_hash) < 32 THEN
        RAISE EXCEPTION 'Invalid tracking token hash' USING ERRCODE = '22000';
    END IF;

    v_items_count := jsonb_array_length(p_payload->'items');
    IF v_items_count IS NULL OR v_items_count = 0 THEN
        RAISE EXCEPTION 'Order must contain at least one item' USING ERRCODE = '22000';
    END IF;

    -- Safe customer upsert: NEVER overwrite a registered customer's profile on checkout
    INSERT INTO public.customers (phone, full_name, default_address, updated_at)
    VALUES (v_customer_phone, v_customer_name, v_delivery_address, v_now)
    ON CONFLICT (phone) DO UPDATE
    SET full_name = CASE
            WHEN public.customers.registered_at IS NOT NULL THEN public.customers.full_name
            ELSE COALESCE(NULLIF(public.customers.full_name, ''), EXCLUDED.full_name)
        END,
        default_address = CASE
            WHEN public.customers.registered_at IS NOT NULL THEN public.customers.default_address
            ELSE COALESCE(NULLIF(public.customers.default_address, ''), EXCLUDED.default_address)
        END,
        updated_at = v_now
    RETURNING id INTO v_customer_id;

    -- Pass 1: Validate items and compute base subtotal, add-ons, and automatic discount
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_payload->'items')
    LOOP
        v_product_id_input := v_item->>'productId';
        v_variant_key_input := v_item->>'variantKey';
        v_variant_id_input := v_item->>'variantId';
        v_quantity_input := (v_item->>'quantity')::INTEGER;

        IF v_quantity_input IS NULL OR v_quantity_input <= 0 OR v_quantity_input > 99 THEN
            RAISE EXCEPTION 'Invalid item quantity: %', v_quantity_input USING ERRCODE = '22000';
        END IF;

        SELECT * INTO v_matched_product
        FROM public.products
        WHERE (slug = v_product_id_input OR id::text = v_product_id_input)
          AND is_published = true
          AND is_active = true;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Product % not found or unavailable', v_product_id_input USING ERRCODE = 'P0002';
        END IF;

        SELECT * INTO v_matched_variant
        FROM public.product_variants
        WHERE product_id = v_matched_product.id
          AND is_available = true
          AND (
              (v_variant_id_input IS NOT NULL AND id::text = v_variant_id_input)
              OR variant_key = v_variant_key_input
          )
        LIMIT 1;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Variant % for product % is not available', COALESCE(v_variant_key_input, v_variant_id_input), v_product_id_input USING ERRCODE = 'P0002';
        END IF;

        v_orig_price := v_matched_variant.price;
        v_disc_amount := 0;

        -- Only consider automatic discounts (requires_coupon = false)
        SELECT * INTO v_best_discount
        FROM public.discounts
        WHERE is_active = true
          AND requires_coupon = false
          AND (starts_at IS NULL OR starts_at <= v_now)
          AND (ends_at IS NULL OR ends_at >= v_now)
          AND (
              variant_id = v_matched_variant.id
              OR (variant_id IS NULL AND product_id = v_matched_product.id)
              OR (variant_id IS NULL AND product_id IS NULL AND category_id = v_matched_product.category_id)
              OR (variant_id IS NULL AND product_id IS NULL AND category_id IS NULL)
          )
        ORDER BY
            CASE
                WHEN variant_id = v_matched_variant.id THEN 4
                WHEN product_id = v_matched_product.id THEN 3
                WHEN category_id = v_matched_product.category_id THEN 2
                ELSE 1
            END DESC,
            priority DESC,
            created_at DESC
        LIMIT 1;

        IF FOUND THEN
            IF v_best_discount.discount_type = 'percentage' THEN
                v_disc_amount := round((v_orig_price * v_best_discount.discount_value / 100.0)::numeric, 2);
            ELSE
                v_disc_amount := LEAST(v_orig_price, v_best_discount.discount_value);
            END IF;
        END IF;

        v_addons_unit_total := 0;
        IF jsonb_typeof(v_item->'addonIds') = 'array' AND jsonb_array_length(v_item->'addonIds') > 0 THEN
            SELECT COALESCE(SUM(price), 0) INTO v_addons_unit_total
            FROM public.product_addons
            WHERE is_available = true
              AND id::text IN (SELECT jsonb_array_elements_text(v_item->'addonIds'))
              AND (product_id IS NULL OR product_id = v_matched_product.id);
        END IF;

        v_base_subtotal := v_base_subtotal + (v_orig_price * v_quantity_input);
        v_addons_grand_total := v_addons_grand_total + (v_addons_unit_total * v_quantity_input);
        v_auto_discount_total := v_auto_discount_total + (v_disc_amount * v_quantity_input);
    END LOOP;

    -- Pass 1b: Optional coupon validation with row-level locking (FOR UPDATE)
    IF v_coupon_code_input IS NOT NULL THEN
        SELECT * INTO v_coupon
        FROM public.coupons
        WHERE code = v_coupon_code_input
        FOR UPDATE;

        IF NOT FOUND THEN
            v_coupon_reason := 'not_found';
        ELSIF v_coupon.customer_id <> v_customer_id THEN
            v_coupon_reason := 'wrong_customer';
        ELSIF v_coupon.status = 'redeemed' THEN
            v_coupon_reason := 'already_redeemed';
        ELSIF v_coupon.status = 'reserved' THEN
            v_coupon_reason := 'already_reserved';
        ELSIF v_coupon.status = 'revoked' THEN
            v_coupon_reason := 'revoked';
        ELSIF v_coupon.status = 'expired' OR v_coupon.expires_at <= v_now THEN
            UPDATE public.coupons
            SET status = 'expired', updated_at = v_now
            WHERE id = v_coupon.id AND status = 'issued';
            v_coupon_reason := 'expired';
        ELSIF v_coupon.status = 'issued' THEN
            IF v_coupon.discount_type = 'percentage' THEN
                v_coupon_discount_total := round((v_base_subtotal * v_coupon.discount_value / 100.0)::numeric, 2);
            ELSE
                v_coupon_discount_total := LEAST(v_base_subtotal, v_coupon.discount_value);
            END IF;

            -- Never stack: only apply coupon if strictly better than automatic discount
            IF v_coupon_discount_total > v_auto_discount_total THEN
                v_coupon_applied := true;
                v_coupon_id := v_coupon.id;
                v_coupon_code_snapshot := v_coupon.code;
                v_coupon_reason := 'applied';
            ELSE
                v_coupon_discount_total := 0;
                v_coupon_reason := 'automatic_discount_better';
            END IF;
        END IF;
    END IF;

    IF v_coupon_applied THEN
        v_applied_discount_total := v_coupon_discount_total;
        v_subtotal := GREATEST(0, v_base_subtotal - v_coupon_discount_total) + v_addons_grand_total;
    ELSE
        v_applied_discount_total := v_auto_discount_total;
        v_subtotal := GREATEST(0, v_base_subtotal - v_auto_discount_total) + v_addons_grand_total;
    END IF;

    IF v_subtotal < 0 THEN
        RAISE EXCEPTION 'Invalid order subtotal' USING ERRCODE = '22000';
    END IF;

    v_order_number := public.generate_order_number();

    INSERT INTO public.orders (
        order_number,
        tracking_token_hash,
        customer_id,
        customer_name_snapshot,
        customer_phone_snapshot,
        delivery_address,
        delivery_notes,
        status,
        payment_method,
        payment_status,
        subtotal,
        discount_total,
        coupon_id,
        coupon_code_snapshot,
        coupon_discount_total,
        automatic_discount_total,
        delivery_fee,
        delivery_fee_confirmed,
        total
    )
    VALUES (
        v_order_number,
        p_tracking_token_hash,
        v_customer_id,
        v_customer_name,
        v_customer_phone,
        v_delivery_address,
        v_delivery_notes,
        'awaiting_whatsapp_confirmation',
        'cod',
        'unpaid',
        v_subtotal,
        v_applied_discount_total,
        v_coupon_id,
        v_coupon_code_snapshot,
        CASE WHEN v_coupon_applied THEN v_coupon_discount_total ELSE 0 END,
        CASE WHEN v_coupon_applied THEN 0 ELSE v_auto_discount_total END,
        NULL,
        false,
        NULL
    )
    RETURNING id INTO v_order_id;

    -- Reserve coupon atomically inside the same transaction
    IF v_coupon_applied THEN
        UPDATE public.coupons
        SET status = 'reserved',
            reserved_order_id = v_order_id,
            updated_at = v_now
        WHERE id = v_coupon_id
          AND status = 'issued';
    END IF;

    -- Pass 2: Insert immutable order_items snapshots
    v_last_item_idx := jsonb_array_length(p_payload->'items');
    v_coupon_remaining := v_coupon_discount_total;
    v_item_idx := 0;

    FOR v_item IN SELECT * FROM jsonb_array_elements(p_payload->'items')
    LOOP
        v_item_idx := v_item_idx + 1;
        v_product_id_input := v_item->>'productId';
        v_variant_key_input := v_item->>'variantKey';
        v_variant_id_input := v_item->>'variantId';
        v_grind_pref_input := NULLIF(trim(v_item->>'grindPreference'), '');
        v_temp_input := NULLIF(trim(v_item->>'temperature'), '');
        v_quantity_input := (v_item->>'quantity')::INTEGER;

        SELECT * INTO v_matched_product
        FROM public.products
        WHERE (slug = v_product_id_input OR id::text = v_product_id_input);

        SELECT * INTO v_matched_variant
        FROM public.product_variants
        WHERE product_id = v_matched_product.id
          AND (
              (v_variant_id_input IS NOT NULL AND id::text = v_variant_id_input)
              OR variant_key = v_variant_key_input
          )
        LIMIT 1;

        v_orig_price := v_matched_variant.price;
        v_line_base := v_orig_price * v_quantity_input;
        v_disc_amount := 0;
        v_disc_label := NULL;

        IF v_coupon_applied THEN
            -- Allocate coupon discount proportionally per unit price cleanly;
            -- keep order_items line_total = unit_price_snapshot * quantity constraint intact.
            IF v_coupon.discount_type = 'percentage' THEN
                v_disc_amount := round((v_orig_price * v_coupon.discount_value / 100.0)::numeric, 2);
            ELSIF v_base_subtotal > 0 THEN
                IF v_item_idx = v_last_item_idx THEN
                    v_disc_amount := round((v_coupon_remaining / v_quantity_input)::numeric, 2);
                ELSE
                    v_disc_amount := round(((v_orig_price * v_coupon_discount_total) / v_base_subtotal)::numeric, 2);
                END IF;
                v_coupon_remaining := GREATEST(0, v_coupon_remaining - (v_disc_amount * v_quantity_input));
            END IF;
            v_disc_amount := LEAST(v_orig_price, GREATEST(0, v_disc_amount));
            v_disc_label := 'كوبون ترحيبي (' || v_coupon_code_snapshot || ')';
        ELSE
            SELECT * INTO v_best_discount
            FROM public.discounts
            WHERE is_active = true
              AND requires_coupon = false
              AND (starts_at IS NULL OR starts_at <= v_now)
              AND (ends_at IS NULL OR ends_at >= v_now)
              AND (
                  variant_id = v_matched_variant.id
                  OR (variant_id IS NULL AND product_id = v_matched_product.id)
                  OR (variant_id IS NULL AND product_id IS NULL AND category_id = v_matched_product.category_id)
                  OR (variant_id IS NULL AND product_id IS NULL AND category_id IS NULL)
              )
            ORDER BY
                CASE
                    WHEN variant_id = v_matched_variant.id THEN 4
                    WHEN product_id = v_matched_product.id THEN 3
                    WHEN category_id = v_matched_product.category_id THEN 2
                    ELSE 1
                END DESC,
                priority DESC,
                created_at DESC
            LIMIT 1;

            IF FOUND THEN
                IF v_best_discount.discount_type = 'percentage' THEN
                    v_disc_amount := round((v_orig_price * v_best_discount.discount_value / 100.0)::numeric, 2);
                ELSE
                    v_disc_amount := LEAST(v_orig_price, v_best_discount.discount_value);
                END IF;
                v_disc_label := v_best_discount.display_label;
            END IF;
        END IF;

        v_addons_unit_total := 0;
        v_addons_json := '[]'::jsonb;
        IF jsonb_typeof(v_item->'addonIds') = 'array' AND jsonb_array_length(v_item->'addonIds') > 0 THEN
            SELECT
                COALESCE(SUM(price), 0),
                COALESCE(
                    jsonb_agg(jsonb_build_object('id', id, 'name_ar', name_ar, 'name_en', name_en, 'price', price)),
                    '[]'::jsonb
                )
            INTO v_addons_unit_total, v_addons_json
            FROM public.product_addons
            WHERE is_available = true
              AND id::text IN (SELECT jsonb_array_elements_text(v_item->'addonIds'))
              AND (product_id IS NULL OR product_id = v_matched_product.id);
        END IF;

        v_final_unit_price := GREATEST(0, v_orig_price - v_disc_amount) + v_addons_unit_total;
        v_line_total := v_final_unit_price * v_quantity_input;

        INSERT INTO public.order_items (
            order_id,
            product_id,
            variant_id,
            product_name_ar_snapshot,
            product_name_en_snapshot,
            product_type_snapshot,
            variant_key_snapshot,
            variant_label_ar_snapshot,
            grind_preference,
            temperature_snapshot,
            addons_snapshot,
            addons_total,
            original_unit_price_snapshot,
            discount_amount_snapshot,
            discount_label_snapshot,
            unit_price_snapshot,
            quantity,
            line_total
        )
        VALUES (
            v_order_id,
            v_matched_product.id,
            v_matched_variant.id,
            v_matched_product.name_ar,
            v_matched_product.name_en,
            v_matched_product.product_type,
            v_matched_variant.variant_key,
            v_matched_variant.label_ar,
            v_grind_pref_input,
            v_temp_input,
            v_addons_json,
            v_addons_unit_total,
            v_orig_price,
            v_disc_amount,
            v_disc_label,
            v_final_unit_price,
            v_quantity_input,
            v_line_total
        );
    END LOOP;

    INSERT INTO public.order_status_history (
        order_id,
        from_status,
        to_status,
        change_reason
    )
    VALUES (
        v_order_id,
        NULL,
        'awaiting_whatsapp_confirmation',
        'Order placed online via website checkout'
    );

    RETURN jsonb_build_object(
        'orderId', v_order_id,
        'orderNumber', v_order_number,
        'status', 'awaiting_whatsapp_confirmation',
        'subtotal', v_subtotal,
        'discountTotal', v_applied_discount_total,
        'couponApplied', v_coupon_applied,
        'couponCode', v_coupon_code_snapshot,
        'couponDiscountTotal', CASE WHEN v_coupon_applied THEN v_coupon_discount_total ELSE 0 END,
        'couponReason', v_coupon_reason,
        'deliveryFee', NULL,
        'total', NULL,
        'createdAt', v_now
    );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.create_order_v1(JSONB, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_order_v1(JSONB, TEXT) TO service_role;

-- ==============================================================================
-- ROLLBACK NOTES (Manual only — do NOT run blindly in production):
--   1. Re-apply create_order_v1 from 20261209000002_commerce_platform_schema.sql
--   2. DROP FUNCTION IF EXISTS public.release_order_coupon_v1(UUID);
--   3. DROP FUNCTION IF EXISTS public.redeem_order_coupon_v1(UUID);
--   4. DROP FUNCTION IF EXISTS public.register_customer_v1(...);
--   5. DROP FUNCTION IF EXISTS public.consume_rate_limit(TEXT, INTEGER, INTEGER);
--   6. DROP TABLE IF EXISTS public.rate_limit_buckets, public.growth_events;
--   7. ALTER TABLE public.orders DROP COLUMN coupon_id, coupon_code_snapshot, ...;
--   8. DROP TABLE IF EXISTS public.coupons;
--   9. ALTER TABLE public.discounts DROP COLUMN requires_coupon, coupon_kind;
--  10. ALTER TABLE public.customers DROP COLUMN registered_at, ...;
-- ==============================================================================
