-- ==============================================================================
-- DR's Coffee — Seed Data: Official Categories & 10 Verified Coffee Bean Products
-- File: supabase/seed.sql
-- Description: Seeds the 3 official bean categories, 10 products, and 30 variants.
-- ==============================================================================

-- 1. Seed Categories
INSERT INTO public.categories (slug, name_ar, name_en, type, display_order, is_active)
VALUES
    ('blended-plain', 'توليفات الكيف (سادة)', 'Blended Plain', 'beans', 1, true),
    ('pure-origin', 'بن أحادي المصدر', 'Pure Origin', 'beans', 2, true),
    ('mixed-blended', 'إسبريسو وتحميص داكن', 'Espresso & Dark Roast', 'beans', 3, true)
ON CONFLICT (slug) DO UPDATE
SET name_ar = EXCLUDED.name_ar,
    name_en = EXCLUDED.name_en,
    type = EXCLUDED.type,
    display_order = EXCLUDED.display_order,
    is_active = EXCLUDED.is_active;

-- 2. Seed Products
-- 2.1. Caffeine Blend (توليفة الكافيين)
INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, roast_level, product_type, is_featured, is_published)
VALUES (
    'caffeine-blend',
    (SELECT id FROM public.categories WHERE slug = 'blended-plain'),
    'توليفة الكافيين',
    'The Caffeine Blend',
    'كافيين عالٍ، وشـي وقوام كثيف ومرارة محسومة.',
    'High caffeine, rich crema, heavy body & bold bitterness.',
    '/images/products/caffeine-blend.jpg',
    'تحميص داكن متوسط',
    'beans',
    true,
    true
)
ON CONFLICT (slug) DO UPDATE
SET name_ar = EXCLUDED.name_ar,
    name_en = EXCLUDED.name_en,
    description_ar = EXCLUDED.description_ar,
    description_en = EXCLUDED.description_en,
    image_url = EXCLUDED.image_url,
    roast_level = EXCLUDED.roast_level,
    is_featured = EXCLUDED.is_featured;

-- 2.2. Balanced Blend (الكيف الموزون)
INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, roast_level, product_type, is_featured, is_published)
VALUES (
    'balanced-blend',
    (SELECT id FROM public.categories WHERE slug = 'blended-plain'),
    'الكيف الموزون',
    'The Balanced Blend',
    'كافيين موزون، وسط وقوام موزون ومرارة متوسطة.',
    'Balanced caffeine, medium body & moderate bitterness.',
    '/images/products/balanced-blend.jpg',
    'تحميص متوسط متزن',
    'beans',
    true,
    true
)
ON CONFLICT (slug) DO UPDATE
SET name_ar = EXCLUDED.name_ar,
    name_en = EXCLUDED.name_en,
    description_ar = EXCLUDED.description_ar,
    description_en = EXCLUDED.description_en,
    image_url = EXCLUDED.image_url,
    roast_level = EXCLUDED.roast_level,
    is_featured = EXCLUDED.is_featured;

-- 2.3. DR's Special Blend (كيف الدكتور)
INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, roast_level, product_type, is_featured, badge_label, is_published)
VALUES (
    'drs-special-blend',
    (SELECT id FROM public.categories WHERE slug = 'blended-plain'),
    'كيف الدكتور',
    'DR''s Special Blend',
    'توليفة كافيين عالٍ ونسبة أرابيكا جيدة - حموضة معتدلة وطعم رائع لآخر رشفة في الكوب.',
    'High caffeine & good Arabica - balanced acidity and amazing taste to the last sip.',
    '/images/products/drs-special-blend.jpg',
    'تحميص خاص متقن',
    'beans',
    true,
    'توقيع الدكتور',
    true
)
ON CONFLICT (slug) DO UPDATE
SET name_ar = EXCLUDED.name_ar,
    name_en = EXCLUDED.name_en,
    description_ar = EXCLUDED.description_ar,
    description_en = EXCLUDED.description_en,
    image_url = EXCLUDED.image_url,
    roast_level = EXCLUDED.roast_level,
    badge_label = EXCLUDED.badge_label,
    is_featured = EXCLUDED.is_featured;

-- 2.4. Elite Blend (كيف النخبة)
INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, roast_level, product_type, is_featured, badge_label, is_published)
VALUES (
    'elite-blend',
    (SELECT id FROM public.categories WHERE slug = 'blended-plain'),
    'كيف النخبة',
    'The Elite Blend',
    'نسبة أرابيكا عالية - حموضة واضحة وطعم خرافي وشهي وقوام أقل.',
    'High Arabica - vibrant acidity, phenomenal taste, lighter body.',
    '/images/products/elite-blend.jpg',
    'تحميص أرابيكا فاخر',
    'beans',
    true,
    'VIP',
    true
)
ON CONFLICT (slug) DO UPDATE
SET name_ar = EXCLUDED.name_ar,
    name_en = EXCLUDED.name_en,
    description_ar = EXCLUDED.description_ar,
    description_en = EXCLUDED.description_en,
    image_url = EXCLUDED.image_url,
    roast_level = EXCLUDED.roast_level,
    badge_label = EXCLUDED.badge_label,
    is_featured = EXCLUDED.is_featured;

-- 2.5. Colombian (كولومبي)
INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, roast_level, product_type, is_featured, is_published)
VALUES (
    'colombian',
    (SELECT id FROM public.categories WHERE slug = 'pure-origin'),
    'كولومبي',
    'Colombian',
    'حموضة وحلاوة متوازنة مع إيحاءات فاخرة.',
    'Balanced acidity and sweetness with premium notes.',
    '/images/products/colombian.jpg',
    'تحميص متوسط-فاتح',
    'beans',
    true,
    true
)
ON CONFLICT (slug) DO UPDATE
SET name_ar = EXCLUDED.name_ar,
    name_en = EXCLUDED.name_en,
    description_ar = EXCLUDED.description_ar,
    description_en = EXCLUDED.description_en,
    image_url = EXCLUDED.image_url,
    roast_level = EXCLUDED.roast_level,
    is_featured = EXCLUDED.is_featured;

-- 2.6. Ethiopian (حبشي - إثيوبي)
INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, roast_level, product_type, is_featured, is_published)
VALUES (
    'ethiopian',
    (SELECT id FROM public.categories WHERE slug = 'pure-origin'),
    'حبشي (إثيوبي)',
    'Ethiopian',
    'نكهات غنية وحموضة فاكهية مميزة.',
    'Rich flavors and distinctive fruity acidity.',
    '/images/products/ethiopian.jpg',
    'تحميص فاتح فاكهي',
    'beans',
    true,
    true
)
ON CONFLICT (slug) DO UPDATE
SET name_ar = EXCLUDED.name_ar,
    name_en = EXCLUDED.name_en,
    description_ar = EXCLUDED.description_ar,
    description_en = EXCLUDED.description_en,
    image_url = EXCLUDED.image_url,
    roast_level = EXCLUDED.roast_level,
    is_featured = EXCLUDED.is_featured;

-- 2.7. Brazilian (برازيلي)
INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, roast_level, product_type, is_featured, is_published)
VALUES (
    'brazilian',
    (SELECT id FROM public.categories WHERE slug = 'pure-origin'),
    'برازيلي',
    'Brazilian',
    'قوام ثقيل وطعم غني مع إيحاءات المكسرات.',
    'Heavy body and rich taste with nutty undertones.',
    '/images/products/brazilian.jpg',
    'تحميص متوسط شوكولاتة',
    'beans',
    true,
    true
)
ON CONFLICT (slug) DO UPDATE
SET name_ar = EXCLUDED.name_ar,
    name_en = EXCLUDED.name_en,
    description_ar = EXCLUDED.description_ar,
    description_en = EXCLUDED.description_en,
    image_url = EXCLUDED.image_url,
    roast_level = EXCLUDED.roast_level,
    is_featured = EXCLUDED.is_featured;

-- 2.8. Dark Roast (قهوة تحميص غامق)
INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, roast_level, product_type, is_featured, is_published)
VALUES (
    'dark-roast',
    (SELECT id FROM public.categories WHERE slug = 'mixed-blended'),
    'قهوة تحميص غامق',
    'Dark Roast Coffee',
    'تحميص داكن قوي غني بالزيوت الطبيعية والنكهة المكثفة.',
    'Intense dark roast, rich in natural oils and bold flavor.',
    '/images/products/dark-roast.jpg',
    'تحميص داكن (Dark Roast)',
    'beans',
    false,
    true
)
ON CONFLICT (slug) DO UPDATE
SET name_ar = EXCLUDED.name_ar,
    name_en = EXCLUDED.name_en,
    description_ar = EXCLUDED.description_ar,
    description_en = EXCLUDED.description_en,
    image_url = EXCLUDED.image_url,
    roast_level = EXCLUDED.roast_level,
    is_featured = EXCLUDED.is_featured;

-- 2.9. Espresso 30/70 (إسبريسو ٣٠/٧٠)
INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, roast_level, product_type, is_featured, is_published)
VALUES (
    'espresso-30-70',
    (SELECT id FROM public.categories WHERE slug = 'mixed-blended'),
    'إسبريسو ٣٠/٧٠',
    'Espresso 30/70',
    'مزيج إسبريسو مثالي يجمع القوام والروعة والنشاط.',
    'Perfect espresso blend for rich crema and energy.',
    '/images/products/espresso-30-70.jpg',
    'تحميص إسبريسو غني',
    'beans',
    true,
    true
)
ON CONFLICT (slug) DO UPDATE
SET name_ar = EXCLUDED.name_ar,
    name_en = EXCLUDED.name_en,
    description_ar = EXCLUDED.description_ar,
    description_en = EXCLUDED.description_en,
    image_url = EXCLUDED.image_url,
    roast_level = EXCLUDED.roast_level,
    is_featured = EXCLUDED.is_featured;

-- 2.10. Espresso 100% Arabica (إسبريسو ١٠٠٪ أرابيكا)
INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, roast_level, product_type, is_featured, badge_label, is_published)
VALUES (
    'espresso-100',
    (SELECT id FROM public.categories WHERE slug = 'mixed-blended'),
    'إسبريسو ١٠٠٪ أرابيكا',
    'Espresso 100%',
    'إسبريسو فاخر نقي ومميز لعشاق النكهة الكلاسيكية.',
    'Premium pure espresso for authentic flavor lovers.',
    '/images/products/espresso-100.jpg',
    'تحميص إسبريسو نقي',
    'beans',
    true,
    '100% Arabica',
    true
)
ON CONFLICT (slug) DO UPDATE
SET name_ar = EXCLUDED.name_ar,
    name_en = EXCLUDED.name_en,
    description_ar = EXCLUDED.description_ar,
    description_en = EXCLUDED.description_en,
    image_url = EXCLUDED.image_url,
    roast_level = EXCLUDED.roast_level,
    badge_label = EXCLUDED.badge_label,
    is_featured = EXCLUDED.is_featured;

-- 3. Seed Product Variants (30 Variants for 10 Products)
-- Macro helper via anonymous plpgsql block
DO $$
DECLARE
    prod RECORD;
BEGIN
    -- 1. caffeine-blend: 160 / 320 / 640
    SELECT id INTO prod FROM public.products WHERE slug = 'caffeine-blend';
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, weight_grams, price, display_order)
    VALUES 
        (prod.id, '250g', 'ربع كيلو (250g)', '250g', 250, 160.00, 1),
        (prod.id, '500g', 'نصف كيلو (500g)', '500g', 500, 320.00, 2),
        (prod.id, '1000g', 'كيلو كامل (1kg)', '1kg', 1000, 640.00, 3)
    ON CONFLICT (product_id, variant_key) DO UPDATE SET price = EXCLUDED.price;

    -- 2. balanced-blend: 180 / 360 / 720
    SELECT id INTO prod FROM public.products WHERE slug = 'balanced-blend';
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, weight_grams, price, display_order)
    VALUES 
        (prod.id, '250g', 'ربع كيلو (250g)', '250g', 250, 180.00, 1),
        (prod.id, '500g', 'نصف كيلو (500g)', '500g', 500, 360.00, 2),
        (prod.id, '1000g', 'كيلو كامل (1kg)', '1kg', 1000, 720.00, 3)
    ON CONFLICT (product_id, variant_key) DO UPDATE SET price = EXCLUDED.price;

    -- 3. drs-special-blend: 220 / 440 / 880
    SELECT id INTO prod FROM public.products WHERE slug = 'drs-special-blend';
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, weight_grams, price, display_order)
    VALUES 
        (prod.id, '250g', 'ربع كيلو (250g)', '250g', 250, 220.00, 1),
        (prod.id, '500g', 'نصف كيلو (500g)', '500g', 500, 440.00, 2),
        (prod.id, '1000g', 'كيلو كامل (1kg)', '1kg', 1000, 880.00, 3)
    ON CONFLICT (product_id, variant_key) DO UPDATE SET price = EXCLUDED.price;

    -- 4. elite-blend: 240 / 480 / 960
    SELECT id INTO prod FROM public.products WHERE slug = 'elite-blend';
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, weight_grams, price, display_order)
    VALUES 
        (prod.id, '250g', 'ربع كيلو (250g)', '250g', 250, 240.00, 1),
        (prod.id, '500g', 'نصف كيلو (500g)', '500g', 500, 480.00, 2),
        (prod.id, '1000g', 'كيلو كامل (1kg)', '1kg', 1000, 960.00, 3)
    ON CONFLICT (product_id, variant_key) DO UPDATE SET price = EXCLUDED.price;

    -- 5. colombian: 272.50 / 545.00 / 1090.00
    SELECT id INTO prod FROM public.products WHERE slug = 'colombian';
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, weight_grams, price, display_order)
    VALUES 
        (prod.id, '250g', 'ربع كيلو (250g)', '250g', 250, 272.50, 1),
        (prod.id, '500g', 'نصف كيلو (500g)', '500g', 500, 545.00, 2),
        (prod.id, '1000g', 'كيلو كامل (1kg)', '1kg', 1000, 1090.00, 3)
    ON CONFLICT (product_id, variant_key) DO UPDATE SET price = EXCLUDED.price;

    -- 6. ethiopian: 187.50 / 375.00 / 750.00
    SELECT id INTO prod FROM public.products WHERE slug = 'ethiopian';
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, weight_grams, price, display_order)
    VALUES 
        (prod.id, '250g', 'ربع كيلو (250g)', '250g', 250, 187.50, 1),
        (prod.id, '500g', 'نصف كيلو (500g)', '500g', 500, 375.00, 2),
        (prod.id, '1000g', 'كيلو كامل (1kg)', '1kg', 1000, 750.00, 3)
    ON CONFLICT (product_id, variant_key) DO UPDATE SET price = EXCLUDED.price;

    -- 7. brazilian: 187.50 / 375.00 / 750.00
    SELECT id INTO prod FROM public.products WHERE slug = 'brazilian';
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, weight_grams, price, display_order)
    VALUES 
        (prod.id, '250g', 'ربع كيلو (250g)', '250g', 250, 187.50, 1),
        (prod.id, '500g', 'نصف كيلو (500g)', '500g', 500, 375.00, 2),
        (prod.id, '1000g', 'كيلو كامل (1kg)', '1kg', 1000, 750.00, 3)
    ON CONFLICT (product_id, variant_key) DO UPDATE SET price = EXCLUDED.price;

    -- 8. dark-roast: 205.00 / 410.00 / 820.00
    SELECT id INTO prod FROM public.products WHERE slug = 'dark-roast';
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, weight_grams, price, display_order)
    VALUES 
        (prod.id, '250g', 'ربع كيلو (250g)', '250g', 250, 205.00, 1),
        (prod.id, '500g', 'نصف كيلو (500g)', '500g', 500, 410.00, 2),
        (prod.id, '1000g', 'كيلو كامل (1kg)', '1kg', 1000, 820.00, 3)
    ON CONFLICT (product_id, variant_key) DO UPDATE SET price = EXCLUDED.price;

    -- 9. espresso-30-70: 240.00 / 480.00 / 960.00
    SELECT id INTO prod FROM public.products WHERE slug = 'espresso-30-70';
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, weight_grams, price, display_order)
    VALUES 
        (prod.id, '250g', 'ربع كيلو (250g)', '250g', 250, 240.00, 1),
        (prod.id, '500g', 'نصف كيلو (500g)', '500g', 500, 480.00, 2),
        (prod.id, '1000g', 'كيلو كامل (1kg)', '1kg', 1000, 960.00, 3)
    ON CONFLICT (product_id, variant_key) DO UPDATE SET price = EXCLUDED.price;

    -- 10. espresso-100: 450.00 / 900.00 / 1800.00
    SELECT id INTO prod FROM public.products WHERE slug = 'espresso-100';
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, weight_grams, price, display_order)
    VALUES 
        (prod.id, '250g', 'ربع كيلو (250g)', '250g', 250, 450.00, 1),
        (prod.id, '500g', 'نصف كيلو (500g)', '500g', 500, 900.00, 2),
        (prod.id, '1000g', 'كيلو كامل (1kg)', '1kg', 1000, 1800.00, 3)
    ON CONFLICT (product_id, variant_key) DO UPDATE SET price = EXCLUDED.price;
END $$;
