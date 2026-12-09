-- ==============================================================================
-- DR's Coffee — Migration 5: Full Commerce Platform Schema
-- File: supabase/migrations/20261209000002_commerce_platform_schema.sql
-- Description: Extends categories, products, product_variants, orders, and
--              order_items; adds discounts & product_addons; updates RLS and
--              trusted server-side pricing inside create_order_v1.
-- ==============================================================================

-- 1. Extend public.categories
ALTER TABLE public.categories
    DROP CONSTRAINT IF EXISTS categories_type_check;

ALTER TABLE public.categories
    ADD CONSTRAINT categories_type_check
    CHECK (type IN ('beans', 'coffee', 'drinks', 'hot_drinks', 'cold_drinks', 'accessories', 'addons', 'general'));

ALTER TABLE public.categories
    ADD COLUMN IF NOT EXISTS description_ar TEXT NULL,
    ADD COLUMN IF NOT EXISTS description_en TEXT NULL,
    ADD COLUMN IF NOT EXISTS image_url TEXT NULL,
    ADD COLUMN IF NOT EXISTS is_visible BOOLEAN NOT NULL DEFAULT true;

-- 2. Extend public.products
ALTER TABLE public.products
    DROP CONSTRAINT IF EXISTS products_product_type_check;

ALTER TABLE public.products
    ADD CONSTRAINT products_product_type_check
    CHECK (product_type IN ('beans', 'coffee', 'drinks', 'hot_drinks', 'cold_drinks', 'addons', 'accessories', 'other'));

ALTER TABLE public.products
    ADD COLUMN IF NOT EXISTS sku TEXT NULL,
    ADD COLUMN IF NOT EXISTS origin TEXT NULL,
    ADD COLUMN IF NOT EXISTS flavor_notes TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS preparation_recommendations TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS is_best_seller BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN IF NOT EXISTS display_priority INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS temperature_options TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS additional_images TEXT[] NOT NULL DEFAULT '{}';

CREATE INDEX IF NOT EXISTS idx_products_type_active_pub
    ON public.products (product_type, is_active, is_published, display_priority DESC);

-- 3. Extend public.product_variants
ALTER TABLE public.product_variants
    ADD COLUMN IF NOT EXISTS sku TEXT NULL,
    ADD COLUMN IF NOT EXISTS stock_quantity INTEGER NULL CHECK (stock_quantity IS NULL OR stock_quantity >= 0),
    ADD COLUMN IF NOT EXISTS track_inventory BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS variant_type TEXT NOT NULL DEFAULT 'weight' CHECK (variant_type IN ('weight', 'size', 'unit'));

-- 4. Create public.discounts
CREATE TABLE IF NOT EXISTS public.discounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    display_label TEXT NOT NULL,
    discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
    discount_value NUMERIC(10, 2) NOT NULL CHECK (discount_value > 0),
    product_id UUID NULL REFERENCES public.products(id) ON DELETE CASCADE,
    variant_id UUID NULL REFERENCES public.product_variants(id) ON DELETE CASCADE,
    category_id UUID NULL REFERENCES public.categories(id) ON DELETE CASCADE,
    starts_at TIMESTAMPTZ NULL,
    ends_at TIMESTAMPTZ NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    priority INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_discount_dates CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at),
    CONSTRAINT chk_percentage_bounds CHECK (discount_type <> 'percentage' OR discount_value <= 100)
);

CREATE INDEX IF NOT EXISTS idx_discounts_active_window
    ON public.discounts (is_active, priority DESC, starts_at, ends_at);

DROP TRIGGER IF EXISTS trg_discounts_updated_at ON public.discounts;
CREATE TRIGGER trg_discounts_updated_at
    BEFORE UPDATE ON public.discounts
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 5. Create public.product_addons (Drink Extras & Configurable Add-ons)
CREATE TABLE IF NOT EXISTS public.product_addons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NULL REFERENCES public.products(id) ON DELETE CASCADE,
    name_ar TEXT NOT NULL,
    name_en TEXT NOT NULL,
    price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    is_available BOOLEAN NOT NULL DEFAULT true,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_addons_product
    ON public.product_addons (product_id, is_available, display_order);

DROP TRIGGER IF EXISTS trg_product_addons_updated_at ON public.product_addons;
CREATE TRIGGER trg_product_addons_updated_at
    BEFORE UPDATE ON public.product_addons
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 6. Extend public.orders & public.order_items
ALTER TABLE public.orders
    DROP CONSTRAINT IF EXISTS orders_status_check;

ALTER TABLE public.orders
    ADD CONSTRAINT orders_status_check
    CHECK (status IN (
        'pending_review',
        'awaiting_whatsapp_confirmation',
        'confirmed',
        'preparing',
        'ready',
        'out_for_delivery',
        'delivered',
        'completed',
        'cancelled'
    ));

ALTER TABLE public.orders
    ADD COLUMN IF NOT EXISTS discount_total NUMERIC(10, 2) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS whatsapp_sent BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.order_items
    ADD COLUMN IF NOT EXISTS product_type_snapshot TEXT NULL,
    ADD COLUMN IF NOT EXISTS temperature_snapshot TEXT NULL,
    ADD COLUMN IF NOT EXISTS addons_snapshot JSONB NOT NULL DEFAULT '[]'::jsonb,
    ADD COLUMN IF NOT EXISTS addons_total NUMERIC(10, 2) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS original_unit_price_snapshot NUMERIC(10, 2) NULL,
    ADD COLUMN IF NOT EXISTS discount_amount_snapshot NUMERIC(10, 2) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS discount_label_snapshot TEXT NULL;

-- 7. Enable RLS and policies on new tables
ALTER TABLE public.discounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_addons ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view active discounts" ON public.discounts;
CREATE POLICY "Public can view active discounts"
    ON public.discounts
    FOR SELECT
    TO anon, authenticated
    USING (is_active = true);

DROP POLICY IF EXISTS "Admins manage discounts" ON public.discounts;
CREATE POLICY "Admins manage discounts"
    ON public.discounts
    FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public can view available addons" ON public.product_addons;
CREATE POLICY "Public can view available addons"
    ON public.product_addons
    FOR SELECT
    TO anon, authenticated
    USING (is_available = true);

DROP POLICY IF EXISTS "Admins manage addons" ON public.product_addons;
CREATE POLICY "Admins manage addons"
    ON public.product_addons
    FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- 8. Ensure storage bucket for product & category images exists
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO NOTHING;

-- 9. Update existing 10 coffee products with origin & flavor notes from official descriptions
UPDATE public.products SET origin = 'كولومبيا', flavor_notes = ARRAY['حموضة متوازنة', 'حلاوة'] WHERE slug = 'colombian' AND origin IS NULL;
UPDATE public.products SET origin = 'إثيوبيا', flavor_notes = ARRAY['نكهات غنية', 'حموضة فاكهية'] WHERE slug = 'ethiopian' AND origin IS NULL;
UPDATE public.products SET origin = 'البرازيل', flavor_notes = ARRAY['قوام ثقيل', 'إيحاءات المكسرات'] WHERE slug = 'brazilian' AND origin IS NULL;
UPDATE public.products SET flavor_notes = ARRAY['كافيين عالٍ', 'قوام كثيف', 'مرارة واضحة'] WHERE slug = 'caffeine-blend' AND array_length(flavor_notes, 1) IS NULL;
UPDATE public.products SET flavor_notes = ARRAY['كافيين موزون', 'قوام متوسط', 'مرارة متوسطة'] WHERE slug = 'balanced-blend' AND array_length(flavor_notes, 1) IS NULL;
UPDATE public.products SET flavor_notes = ARRAY['كافيين عالٍ', 'أرابيكا جيدة', 'حموضة معتدلة'] WHERE slug = 'drs-special-blend' AND array_length(flavor_notes, 1) IS NULL;
UPDATE public.products SET flavor_notes = ARRAY['أرابيكا عالية', 'حموضة واضحة', 'قوام أخف'] WHERE slug = 'elite-blend' AND array_length(flavor_notes, 1) IS NULL;
UPDATE public.products SET flavor_notes = ARRAY['تحميص قوي', 'زيوت طبيعية', 'نكهة مكثفة'], preparation_recommendations = ARRAY['turkish'] WHERE slug = 'dark-roast' AND array_length(flavor_notes, 1) IS NULL;
UPDATE public.products SET flavor_notes = ARRAY['قوام غني', 'كريما'], preparation_recommendations = ARRAY['espresso'] WHERE slug = 'espresso-30-70' AND array_length(flavor_notes, 1) IS NULL;
UPDATE public.products SET flavor_notes = ARRAY['100% أرابيكا', 'نكهة كلاسيكية'], preparation_recommendations = ARRAY['espresso'] WHERE slug = 'espresso-100' AND array_length(flavor_notes, 1) IS NULL;

-- 10. Upgrade create_order_v1 with trusted server-side discount & add-on pricing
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
    v_discount_total NUMERIC(10, 2) := 0;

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
    v_addon RECORD;

    v_orig_price NUMERIC(10, 2);
    v_disc_amount NUMERIC(10, 2);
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

    -- Pass 1: Validate and compute trusted totals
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

        -- Find highest-priority active valid discount (no stacking)
        SELECT * INTO v_best_discount
        FROM public.discounts
        WHERE is_active = true
          AND (starts_at IS NULL OR starts_at <= now())
          AND (ends_at IS NULL OR ends_at >= now())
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

        v_final_unit_price := GREATEST(0, v_orig_price - v_disc_amount) + v_addons_unit_total;
        v_subtotal := v_subtotal + (v_final_unit_price * v_quantity_input);
        v_discount_total := v_discount_total + (v_disc_amount * v_quantity_input);
    END LOOP;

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
        v_discount_total,
        NULL,
        false,
        NULL
    )
    RETURNING id INTO v_order_id;

    -- Pass 2: Insert immutable order_items snapshots
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_payload->'items')
    LOOP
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

        SELECT * INTO v_best_discount
        FROM public.discounts
        WHERE is_active = true
          AND (starts_at IS NULL OR starts_at <= now())
          AND (ends_at IS NULL OR ends_at >= now())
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
        'discountTotal', v_discount_total,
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
