-- ==============================================================================
-- DR's Coffee — Migration 10: Fix PL/pgSQL unassigned v_coupon record on no-coupon orders
-- File: supabase/migrations/20261223000005_fix_create_order_v1_no_coupon.sql
-- Description: Uses nested IF v_coupon_found THEN IF v_coupon.discount_type...
--              because PL/pgSQL does not short-circuit RECORD field evaluation.
-- ==============================================================================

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

        IF v_coupon_found THEN
            IF v_coupon.discount_type = 'percentage' THEN
                v_unit_coupon_disc := LEAST(v_orig_price, round((v_orig_price * v_coupon.discount_value / 100.0)::numeric, 2));
                v_coupon_discount_total := v_coupon_discount_total + (v_unit_coupon_disc * v_quantity_input);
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
