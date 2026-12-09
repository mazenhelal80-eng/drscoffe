-- ==============================================================================
-- DR's Coffee — Migration 4: Add 150g Variants & Optional Grind Preference
-- File: supabase/migrations/20261209000001_add_150g_variants_and_grind.sql
-- Description: Backward-compatible addition of 150g package variants (minimum
--              selectable weight) and optional grind_preference on order_items.
-- ==============================================================================

-- 1. Add optional grind_preference column to order_items (backward-compatible)
ALTER TABLE public.order_items
    ADD COLUMN IF NOT EXISTS grind_preference TEXT NULL;

-- 2. Seed 150g variants for all 10 official products (idempotent)
DO $$
DECLARE
    v_items JSONB := '[
        {"slug": "caffeine-blend",    "price": 96.00},
        {"slug": "balanced-blend",    "price": 108.00},
        {"slug": "drs-special-blend", "price": 132.00},
        {"slug": "elite-blend",       "price": 144.00},
        {"slug": "colombian",         "price": 163.50},
        {"slug": "ethiopian",         "price": 112.50},
        {"slug": "brazilian",         "price": 112.50},
        {"slug": "dark-roast",        "price": 123.00},
        {"slug": "espresso-30-70",    "price": 144.00},
        {"slug": "espresso-100",      "price": 270.00}
    ]'::jsonb;
    v_entry JSONB;
    v_prod_id UUID;
BEGIN
    FOR v_entry IN SELECT * FROM jsonb_array_elements(v_items)
    LOOP
        SELECT id INTO v_prod_id
        FROM public.products
        WHERE slug = v_entry->>'slug';

        IF v_prod_id IS NOT NULL THEN
            INSERT INTO public.product_variants (
                product_id,
                variant_key,
                label_ar,
                label_en,
                weight_grams,
                price,
                is_available,
                display_order
            )
            VALUES (
                v_prod_id,
                '150g',
                '150 جرام',
                '150g',
                150,
                (v_entry->>'price')::NUMERIC(10, 2),
                true,
                0
            )
            ON CONFLICT (product_id, variant_key) DO UPDATE
            SET price = EXCLUDED.price,
                weight_grams = EXCLUDED.weight_grams,
                display_order = EXCLUDED.display_order;
        END IF;
    END LOOP;
END $$;

-- 3. Update create_order_v1 backward-compatibly to persist optional grindPreference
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
    v_customer_id UUID;
    v_order_id UUID;
    v_order_number TEXT;
    v_subtotal NUMERIC(10, 2) := 0;

    v_item JSONB;
    v_product_id_input TEXT;
    v_variant_key_input TEXT;
    v_grind_pref_input TEXT;
    v_quantity_input INTEGER;

    v_matched_product RECORD;
    v_matched_variant RECORD;
    v_line_total NUMERIC(10, 2);

    v_items_count INTEGER;
BEGIN
    v_customer_name := trim(p_payload->>'customerName');
    v_customer_phone := trim(p_payload->>'customerPhone');
    v_delivery_address := trim(p_payload->>'deliveryAddress');
    v_delivery_notes := NULLIF(trim(p_payload->>'deliveryNotes'), '');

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

    INSERT INTO public.customers (phone, full_name, default_address, updated_at)
    VALUES (v_customer_phone, v_customer_name, v_delivery_address, now())
    ON CONFLICT (phone) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        default_address = EXCLUDED.default_address,
        updated_at = now()
    RETURNING id INTO v_customer_id;

    FOR v_item IN SELECT * FROM jsonb_array_elements(p_payload->'items')
    LOOP
        v_product_id_input := v_item->>'productId';
        v_variant_key_input := v_item->>'variantKey';
        v_quantity_input := (v_item->>'quantity')::INTEGER;

        IF v_quantity_input IS NULL OR v_quantity_input <= 0 OR v_quantity_input > 99 THEN
            RAISE EXCEPTION 'Invalid item quantity: %', v_quantity_input USING ERRCODE = '22000';
        END IF;

        SELECT * INTO v_matched_product
        FROM public.products
        WHERE (slug = v_product_id_input OR id::text = v_product_id_input)
          AND is_published = true;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Product % not found or not published', v_product_id_input USING ERRCODE = 'P0002';
        END IF;

        SELECT * INTO v_matched_variant
        FROM public.product_variants
        WHERE product_id = v_matched_product.id
          AND variant_key = v_variant_key_input
          AND is_available = true;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Variant % for product % is not available', v_variant_key_input, v_product_id_input USING ERRCODE = 'P0002';
        END IF;

        v_subtotal := v_subtotal + (v_matched_variant.price * v_quantity_input);
    END LOOP;

    IF v_subtotal <= 0 THEN
        RAISE EXCEPTION 'Order subtotal must be greater than zero' USING ERRCODE = '22000';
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
        'pending_review',
        'cod',
        'unpaid',
        v_subtotal,
        NULL,
        false,
        NULL
    )
    RETURNING id INTO v_order_id;

    FOR v_item IN SELECT * FROM jsonb_array_elements(p_payload->'items')
    LOOP
        v_product_id_input := v_item->>'productId';
        v_variant_key_input := v_item->>'variantKey';
        v_grind_pref_input := NULLIF(trim(v_item->>'grindPreference'), '');
        v_quantity_input := (v_item->>'quantity')::INTEGER;

        SELECT * INTO v_matched_product
        FROM public.products
        WHERE (slug = v_product_id_input OR id::text = v_product_id_input);

        SELECT * INTO v_matched_variant
        FROM public.product_variants
        WHERE product_id = v_matched_product.id
          AND variant_key = v_variant_key_input;

        v_line_total := v_matched_variant.price * v_quantity_input;

        INSERT INTO public.order_items (
            order_id,
            product_id,
            variant_id,
            product_name_ar_snapshot,
            product_name_en_snapshot,
            variant_key_snapshot,
            variant_label_ar_snapshot,
            grind_preference,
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
            v_matched_variant.variant_key,
            v_matched_variant.label_ar,
            v_grind_pref_input,
            v_matched_variant.price,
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
        'pending_review',
        'Order placed online via website checkout'
    );

    RETURN jsonb_build_object(
        'orderId', v_order_id,
        'orderNumber', v_order_number,
        'status', 'pending_review',
        'subtotal', v_subtotal,
        'deliveryFee', NULL,
        'total', NULL,
        'createdAt', now()
    );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.create_order_v1(JSONB, TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.create_order_v1(JSONB, TEXT) FROM anon;
REVOKE EXECUTE ON FUNCTION public.create_order_v1(JSONB, TEXT) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.create_order_v1(JSONB, TEXT) TO service_role;
