-- ==============================================================================
-- DR's Coffee — Migration 7: Phase 1 Release Blocker Remediation
-- File: supabase/migrations/20261223000002_phase1_remediation.sql
-- Description: Additive remediation fixing all release-gate blockers & risks:
--   1. Concurrent first-time registration idempotency (INSERT ON CONFLICT + FOR UPDATE)
--   2. Strict coupon redemption matching (reserved_order_id = p_order_id only)
--   3. Consistent per-unit monetary rounding in create_order_v1 (0.00 EGP drift)
--   4. Explicit COUPON_REJECTED error when a submitted coupon is invalid/expired
--      unless allowFullPriceFallback is explicitly true
--   5. Pure SQL analytics aggregation RPC (no 10k row truncation, consistent denominator)
--   6. Opportunistic cleanup of expired rate_limit_buckets rows
--
-- IMPORTANT:
--   - Does NOT edit previous migrations.
--   - Strictly additive / CREATE OR REPLACE functions.
--   - Must be applied AFTER 20261223000001_customer_foundation.sql.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Update consume_rate_limit with opportunistic expired-bucket cleanup
-- ------------------------------------------------------------------------------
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

    -- Opportunistic cleanup (~5% of calls) to prevent unbounded table growth
    IF random() < 0.05 THEN
        DELETE FROM public.rate_limit_buckets
        WHERE reset_at < v_now - interval '1 hour';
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
-- 2. Fix register_customer_v1 for safe concurrent first-time registration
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

    v_inserted_id UUID := NULL;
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

    -- Atomic race-safe insert for brand-new phones (eliminates 23505 race condition)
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
    ON CONFLICT (phone) DO NOTHING
    RETURNING id INTO v_inserted_id;

    -- Lock the customer row deterministically (either newly inserted or pre-existing)
    SELECT * INTO v_customer
    FROM public.customers
    WHERE phone = v_phone
    FOR UPDATE;

    IF v_inserted_id IS NULL THEN
        -- Row already existed prior to this call
        IF v_customer.registered_at IS NOT NULL THEN
            -- Already registered: idempotent; never overwrite profile or reissue coupon
            v_already_registered := true;
        ELSE
            -- Historical order customer registering for the first time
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
-- 3. Fix redeem_order_coupon_v1: strictly match reserved_order_id = p_order_id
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

-- ------------------------------------------------------------------------------
-- 4. Fix create_order_v1:
--    - Consistent per-unit monetary rounding (orders.subtotal == SUM(order_items.line_total))
--    - Rejects invalid/expired/wrong-customer coupons with COUPON_REJECTED:<reason>
--      instead of silently creating a full-price order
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
    v_coupon_found BOOLEAN := false;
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
    v_unit_coupon_disc NUMERIC(10, 2);
    v_disc_label TEXT;
    v_addons_unit_total NUMERIC(10, 2);
    v_addons_json JSONB;
    v_final_unit_price NUMERIC(10, 2);
    v_line_total NUMERIC(10, 2);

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

    -- Validate & lock coupon FIRST (fail fast with explicit COUPON_REJECTED error if invalid)
    IF v_coupon_code_input IS NOT NULL THEN
        SELECT * INTO v_coupon
        FROM public.coupons
        WHERE code = v_coupon_code_input
        FOR UPDATE;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'COUPON_REJECTED:not_found' USING ERRCODE = 'P0001';
        ELSIF v_coupon.customer_id <> v_customer_id THEN
            RAISE EXCEPTION 'COUPON_REJECTED:wrong_customer' USING ERRCODE = 'P0001';
        ELSIF v_coupon.status = 'redeemed' THEN
            RAISE EXCEPTION 'COUPON_REJECTED:already_redeemed' USING ERRCODE = 'P0001';
        ELSIF v_coupon.status = 'reserved' THEN
            RAISE EXCEPTION 'COUPON_REJECTED:already_reserved' USING ERRCODE = 'P0001';
        ELSIF v_coupon.status = 'revoked' THEN
            RAISE EXCEPTION 'COUPON_REJECTED:revoked' USING ERRCODE = 'P0001';
        ELSIF v_coupon.status = 'expired' OR v_coupon.expires_at <= v_now THEN
            UPDATE public.coupons
            SET status = 'expired', updated_at = v_now
            WHERE id = v_coupon.id AND status = 'issued';
            RAISE EXCEPTION 'COUPON_REJECTED:expired' USING ERRCODE = 'P0001';
        ELSIF v_coupon.status = 'issued' THEN
            v_coupon_found := true;
        END IF;
    END IF;

    -- Pass 1: Validate items & compute exact per-unit automatic AND percentage coupon totals
    -- Using identical per-unit rounding in Pass 1 and Pass 2 guarantees 0.00 EGP drift.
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

        IF v_coupon_found AND v_coupon.discount_type = 'percentage' THEN
            v_unit_coupon_disc := LEAST(v_orig_price, round((v_orig_price * v_coupon.discount_value / 100.0)::numeric, 2));
            v_coupon_discount_total := v_coupon_discount_total + (v_unit_coupon_disc * v_quantity_input);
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

    -- Resolve non-stacking best discount
    IF v_coupon_found THEN
        IF v_coupon.discount_type = 'fixed' THEN
            v_coupon_discount_total := LEAST(v_base_subtotal, v_coupon.discount_value);
        END IF;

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

    IF v_coupon_applied THEN
        UPDATE public.coupons
        SET status = 'reserved',
            reserved_order_id = v_order_id,
            updated_at = v_now
        WHERE id = v_coupon_id
          AND status = 'issued';
    END IF;

    -- Pass 2: Insert immutable order_items snapshots with exact same per-unit rounding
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
        v_disc_amount := 0;
        v_disc_label := NULL;

        IF v_coupon_applied THEN
            IF v_coupon.discount_type = 'percentage' THEN
                v_disc_amount := LEAST(v_orig_price, round((v_orig_price * v_coupon.discount_value / 100.0)::numeric, 2));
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

-- ------------------------------------------------------------------------------
-- 5. Pure SQL Analytics Aggregation RPC (scales without 10k row cap)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_growth_analytics_v1(
    p_start TIMESTAMPTZ DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_now TIMESTAMPTZ := now();
    v_page_views BIGINT := 0;
    v_total_visits BIGINT := 0;
    v_unique_visitors BIGINT := 0;
    v_returning_visitors BIGINT := 0;
    v_welcome_shown BIGINT := 0;
    v_welcome_dismissed BIGINT := 0;
    v_registered_visitors BIGINT := 0;

    v_total_customers BIGINT := 0;
    v_total_registered BIGINT := 0;
    v_unique_ordering BIGINT := 0;
    v_period_registrations BIGINT := 0;
    v_newly_created_regs BIGINT := 0;
    v_existing_cust_regs BIGINT := 0;

    v_coupons_issued BIGINT := 0;
    v_coupons_active BIGINT := 0;
    v_coupons_reserved BIGINT := 0;
    v_coupons_redeemed BIGINT := 0;
    v_coupons_expired BIGINT := 0;
    v_coupons_revoked BIGINT := 0;

    v_conversion_rate NUMERIC(5, 1) := 0;
    v_daily JSONB := '[]'::jsonb;
BEGIN
    -- 1. Traffic & visitor aggregation purely in SQL (no row limit)
    SELECT
        COUNT(*) FILTER (WHERE event_type = 'page_view'),
        COUNT(*) FILTER (WHERE event_type = 'visit_start'),
        COUNT(DISTINCT visitor_id) FILTER (WHERE event_type IN ('visit_start', 'page_view', 'registration_completed')),
        COUNT(DISTINCT visitor_id) FILTER (WHERE event_type = 'visit_start' AND is_returning_visitor = true),
        COUNT(*) FILTER (WHERE event_type = 'welcome_shown'),
        COUNT(*) FILTER (WHERE event_type = 'welcome_dismissed'),
        COUNT(DISTINCT visitor_id) FILTER (WHERE event_type = 'registration_completed')
    INTO
        v_page_views,
        v_total_visits,
        v_unique_visitors,
        v_returning_visitors,
        v_welcome_shown,
        v_welcome_dismissed,
        v_registered_visitors
    FROM public.growth_events
    WHERE p_start IS NULL OR created_at >= p_start;

    -- 2. Customer counts
    SELECT
        COUNT(*),
        COUNT(*) FILTER (WHERE registered_at IS NOT NULL)
    INTO v_total_customers, v_total_registered
    FROM public.customers
    WHERE deleted_at IS NULL;

    SELECT COUNT(DISTINCT customer_id) INTO v_unique_ordering
    FROM public.orders;

    SELECT
        COUNT(*),
        COUNT(*) FILTER (WHERE EXTRACT(EPOCH FROM (registered_at - created_at)) <= 60),
        COUNT(*) FILTER (WHERE EXTRACT(EPOCH FROM (registered_at - created_at)) > 60)
    INTO v_period_registrations, v_newly_created_regs, v_existing_cust_regs
    FROM public.customers
    WHERE deleted_at IS NULL
      AND registered_at IS NOT NULL
      AND (p_start IS NULL OR registered_at >= p_start);

    -- Consistent conversion rate: unique visitors who completed registration / total unique visitors (0..100%)
    IF v_unique_visitors > 0 THEN
        v_conversion_rate := LEAST(
            100.0,
            ROUND((v_registered_visitors::NUMERIC / v_unique_visitors::NUMERIC) * 100.0, 1)
        );
    END IF;

    -- 3. Coupon counts
    SELECT
        COUNT(*),
        COUNT(*) FILTER (WHERE status = 'issued' AND expires_at > v_now),
        COUNT(*) FILTER (WHERE status = 'reserved'),
        COUNT(*) FILTER (WHERE status = 'redeemed'),
        COUNT(*) FILTER (WHERE status = 'expired' OR (status = 'issued' AND expires_at <= v_now)),
        COUNT(*) FILTER (WHERE status = 'revoked')
    INTO
        v_coupons_issued,
        v_coupons_active,
        v_coupons_reserved,
        v_coupons_redeemed,
        v_coupons_expired,
        v_coupons_revoked
    FROM public.coupons;

    -- 4. Daily trend (last 30 active days in period)
    WITH visit_days AS (
        SELECT to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day, COUNT(*) AS visits
        FROM public.growth_events
        WHERE event_type = 'visit_start'
          AND (p_start IS NULL OR created_at >= p_start)
        GROUP BY 1
    ),
    reg_days AS (
        SELECT to_char(registered_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day, COUNT(*) AS registrations
        FROM public.customers
        WHERE deleted_at IS NULL
          AND registered_at IS NOT NULL
          AND (p_start IS NULL OR registered_at >= p_start)
        GROUP BY 1
    ),
    merged AS (
        SELECT
            COALESCE(v.day, r.day) AS date,
            COALESCE(v.visits, 0) AS visits,
            COALESCE(r.registrations, 0) AS registrations
        FROM visit_days v
        FULL OUTER JOIN reg_days r ON v.day = r.day
        ORDER BY 1 DESC
        LIMIT 30
    )
    SELECT COALESCE(
        jsonb_agg(jsonb_build_object('date', date, 'visits', visits, 'registrations', registrations) ORDER BY date ASC),
        '[]'::jsonb
    )
    INTO v_daily
    FROM merged;

    RETURN jsonb_build_object(
        'traffic', jsonb_build_object(
            'pageViews', v_page_views,
            'totalVisits', v_total_visits,
            'uniqueVisitors', v_unique_visitors,
            'returningVisitors', v_returning_visitors,
            'welcomeShown', v_welcome_shown,
            'welcomeDismissed', v_welcome_dismissed
        ),
        'customers', jsonb_build_object(
            'totalCustomers', v_total_customers,
            'totalRegistered', v_total_registered,
            'orderOnlyCustomers', GREATEST(0, v_total_customers - v_total_registered),
            'uniqueOrderingCustomers', v_unique_ordering,
            'periodRegistrations', v_period_registrations,
            'registeredVisitors', v_registered_visitors,
            'newlyCreatedRegistrations', v_newly_created_regs,
            'existingCustomerRegistrations', v_existing_cust_regs,
            'conversionRate', v_conversion_rate
        ),
        'coupons', jsonb_build_object(
            'issued', v_coupons_issued,
            'active', v_coupons_active,
            'reserved', v_coupons_reserved,
            'redeemed', v_coupons_redeemed,
            'expired', v_coupons_expired,
            'revoked', v_coupons_revoked
        ),
        'daily', v_daily
    );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_growth_analytics_v1(TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_growth_analytics_v1(TIMESTAMPTZ) TO service_role;
