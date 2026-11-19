-- ==============================================================================
-- DR's Coffee — Migration 3: Atomic Order Creation RPC (create_order_v1)
-- File: supabase/migrations/20261119000003_create_order_rpc.sql
-- Description: Creates the atomic stored procedure for trusted order creation.
-- ==============================================================================

-- Create a dedicated sequence for order numbers
CREATE SEQUENCE IF NOT EXISTS public.order_number_seq START WITH 1 INCREMENT BY 1;

-- Function: Generates human-readable sequential order number e.g. DRS-202611-0001
CREATE OR REPLACE FUNCTION public.generate_order_number()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_year_month TEXT;
    v_seq_val BIGINT;
    v_order_num TEXT;
BEGIN
    v_year_month := to_char(now(), 'YYYYMM');
    v_seq_val := nextval('public.order_number_seq');
    v_order_num := 'DRS-' || v_year_month || '-' || lpad(v_seq_val::text, 4, '0');
    RETURN v_order_num;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.generate_order_number() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.generate_order_number() FROM anon;
REVOKE EXECUTE ON FUNCTION public.generate_order_number() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.generate_order_number() TO service_role;

-- Function: create_order_v1
-- Atomic order placement procedure recalculating prices and snapshots strictly from database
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
    v_quantity_input INTEGER;
    
    v_matched_product RECORD;
    v_matched_variant RECORD;
    v_line_total NUMERIC(10, 2);
    
    v_items_count INTEGER;
BEGIN
    -- 1. Extract and sanitize customer payload fields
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

    -- 2. Upsert Customer Record by normalized Egyptian phone number
    INSERT INTO public.customers (phone, full_name, default_address, updated_at)
    VALUES (v_customer_phone, v_customer_name, v_delivery_address, now())
    ON CONFLICT (phone) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        default_address = EXCLUDED.default_address,
        updated_at = now()
    RETURNING id INTO v_customer_id;

    -- 3. Validate all items and pre-calculate subtotal from verified database prices
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_payload->'items')
    LOOP
        v_product_id_input := v_item->>'productId';
        v_variant_key_input := v_item->>'variantKey';
        v_quantity_input := (v_item->>'quantity')::INTEGER;

        IF v_quantity_input IS NULL OR v_quantity_input <= 0 OR v_quantity_input > 99 THEN
            RAISE EXCEPTION 'Invalid item quantity: %', v_quantity_input USING ERRCODE = '22000';
        END IF;

        -- Match product by slug or id
        SELECT * INTO v_matched_product
        FROM public.products
        WHERE (slug = v_product_id_input OR id::text = v_product_id_input)
          AND is_published = true;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Product % not found or not published', v_product_id_input USING ERRCODE = 'P0002';
        END IF;

        -- Match variant
        SELECT * INTO v_matched_variant
        FROM public.product_variants
        WHERE product_id = v_matched_product.id
          AND variant_key = v_variant_key_input
          AND is_available = true;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Variant % for product % is not available', v_variant_key_input, v_product_id_input USING ERRCODE = 'P0002';
        END IF;

        -- Accumulate trusted subtotal
        v_subtotal := v_subtotal + (v_matched_variant.price * v_quantity_input);
    END LOOP;

    IF v_subtotal <= 0 THEN
        RAISE EXCEPTION 'Order subtotal must be greater than zero' USING ERRCODE = '22000';
    END IF;

    -- 4. Generate sequential order number
    v_order_number := public.generate_order_number();

    -- 5. Insert order header with exact subtotal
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
        NULL,           -- delivery_fee is NULL until confirmed by store phone call
        false,
        NULL            -- total is NULL until delivery fee confirmed
    )
    RETURNING id INTO v_order_id;

    -- 6. Insert verified snapshot items
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_payload->'items')
    LOOP
        v_product_id_input := v_item->>'productId';
        v_variant_key_input := v_item->>'variantKey';
        v_quantity_input := (v_item->>'quantity')::INTEGER;

        SELECT * INTO v_matched_product
        FROM public.products
        WHERE (slug = v_product_id_input OR id::text = v_product_id_input);

        SELECT * INTO v_matched_variant
        FROM public.product_variants
        WHERE product_id = v_matched_product.id
          AND variant_key = v_variant_key_input;

        v_line_total := v_matched_variant.price * v_quantity_input;

        -- Insert snapshot order item
        INSERT INTO public.order_items (
            order_id,
            product_id,
            variant_id,
            product_name_ar_snapshot,
            product_name_en_snapshot,
            variant_key_snapshot,
            variant_label_ar_snapshot,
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
            v_matched_variant.price,
            v_quantity_input,
            v_line_total
        );
    END LOOP;

    -- 7. Insert initial status history entry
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

    -- 8. Return response object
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

-- Restrict execution: create_order_v1 can ONLY be executed by service_role (Next.js server API)
-- Anon users and public cannot invoke create_order_v1 directly via PostgREST
REVOKE EXECUTE ON FUNCTION public.create_order_v1(JSONB, TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.create_order_v1(JSONB, TEXT) FROM anon;
REVOKE EXECUTE ON FUNCTION public.create_order_v1(JSONB, TEXT) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.create_order_v1(JSONB, TEXT) TO service_role;
