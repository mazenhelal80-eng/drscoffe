-- ==============================================================================
-- DR's Coffee — Full Catalog Seed (16 Categories, 95 Products: 4 Blends + 91 Drinks)
-- File: supabase/seed.sql
-- ==============================================================================

-- 1. Clear all existing products and categories
DELETE FROM public.products;
DELETE FROM public.categories;

-- 2. Seed all 16 categories in exact priority order (توليفات بن الدوك first)
INSERT INTO public.categories (slug, name_ar, name_en, description_ar, type, display_order, is_active, is_visible)
VALUES
    ('el-dok-blends', 'توليفات بن الدوك', 'DR''s Coffee Blends', 'توليفات بن الدوك الحصرية المحمصة بعناية فائقة — الأولوية الأولى لعشاق القهوة الأصيلة.', 'beans', 1, true, true),
    ('fizz-drinks', 'مشروبات غازية', 'Fizz Drinks', 'مشروبات فوارة منعشة بنكهات الفواكه الطبيعية.', 'cold_drinks', 2, true, true),
    ('hot-drinks', 'مشروبات ساخنة', 'Hot Drinks', 'تشكيلة غنية من الهوت شوكليت والسيدر الساخن.', 'hot_drinks', 3, true, true),
    ('iced-latte-collection', 'مجموعة الآيس لاتيه', 'Iced Latte Collection', 'تشكيلة مميزة من الآيس لاتيه البارد بنكهات فاخرة.', 'cold_drinks', 4, true, true),
    ('hot-latte', 'لاتيه ساخن', 'Hot Latte', 'لاتيه ساخن كريمي بنكهات مختارة.', 'hot_drinks', 5, true, true),
    ('coffee-and-milk', 'قهوة وحليب', 'Coffee & Milk', 'توازن مثالي بين الإسبريسو الغني والحليب المخملي.', 'hot_drinks', 6, true, true),
    ('refreshers', 'المجموعة المنعشة', 'Refreshers', 'مشروبات فاكهية باردة ومنعشة.', 'cold_drinks', 7, true, true),
    ('arabic-turkish-coffee', 'القهوة العربية والتركية', 'Arabic & Turkish Coffee', 'قهوة تركي وفرنساوي وقهوة الدكتور بطعم أصيل.', 'hot_drinks', 8, true, true),
    ('frappe', 'الفرابيه', 'Frappe', 'مشروبات فرابيه مثلجة غنية بالكوكيز واللوتس والأوريو والبيستاشيو.', 'cold_drinks', 9, true, true),
    ('italian-family', 'العائلة الإيطالية', 'Italian Family', 'الكلاسيكيات الإيطالية الأصيلة من كابتشينو وماكياتو وأفوجاتو.', 'hot_drinks', 10, true, true),
    ('herbs-and-tea', 'الأعشاب والشاي', 'Herbs & Tea', 'تشكيلة دافئة من الشاي والأعشاب الطبيعية.', 'hot_drinks', 11, true, true),
    ('espresso-bar', 'الإسبريسو', 'Espresso', 'إسبريسو نقي وتقطير مختص ومشروبات القهوة السوداء.', 'drinks', 12, true, true),
    ('doctors-creations', 'ابتكارات الدكتور', 'Doctor''s Creations', 'وصفات حصرية من ابتكار بار DR''s Coffee.', 'drinks', 13, true, true),
    ('matcha', 'الماتشا (Matcha)', 'Matcha', 'مشروبات الماتشا اليابانية الفاخرة الساخنة والمثلجة.', 'drinks', 14, true, true),
    ('iced-tea-collection', 'الآيس تي (Iced Tea)', 'Iced Tea', 'شاي مثلج منعش بنكهات الفواكه والنعناع.', 'cold_drinks', 15, true, true),
    ('coffee-cultures', 'ثقافات القهوة (Coffee Cultures)', 'Coffee Cultures', 'مشروبات قهوة عالمية مستوحاة من ثقافات القهوة حول العالم.', 'drinks', 16, true, true);

-- 3. Seed all 95 products and variants
DO $$
DECLARE
    v_prod_id UUID;
BEGIN
    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, roast_level, flavor_notes, badge_label, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('blend-kaif-el-doctor', (SELECT id FROM public.categories WHERE slug = 'el-dok-blends'), 'توليفة كيف الدكتور', 'DR''s Special Blend', 'توليفة كافيين عالٍ ونسبة أرابيكا جيدة — حموضة معتدلة وطعم رائع لآخر رشفة في الكوب.', 'High caffeine & good Arabica — balanced acidity and amazing taste to the last sip.', '/images/blends/blend-kaif-el-doctor.jpg', 'تحميص خاص متقن', ARRAY['كافيين عالٍ', 'أرابيكا جيدة', 'حموضة معتدلة'], 'توقيع الدكتور', 'beans', true, true, true, true, 2000)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, weight_grams, price, variant_type, is_available, display_order)
    VALUES
        (v_prod_id, '1000g', 'كيلو كامل (1kg)', '1kg', 1000, 880.00, 'weight', true, 1),
        (v_prod_id, '500g', 'نصف كيلو (500g)', '500g', 500, 440.00, 'weight', true, 2),
        (v_prod_id, '250g', 'ربع كيلو (250g)', '250g', 250, 220.00, 'weight', true, 3),
        (v_prod_id, '150g', '150 جرام', '150g', 150, 132.00, 'weight', true, 4);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, roast_level, flavor_notes, badge_label, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('blend-caffeine', (SELECT id FROM public.categories WHERE slug = 'el-dok-blends'), 'توليفة الكافيين', 'The Caffeine Blend', 'كافيين عالٍ، وشـي وقوام كثيف ومرارة محسومة.', 'High caffeine, rich crema, heavy body & bold bitterness.', '/images/blends/blend-caffeine.jpg', 'تحميص داكن متوسط', ARRAY['كافيين عالٍ', 'قوام كثيف', 'مرارة واضحة'], 'الأعلى كافيين', 'beans', true, true, true, true, 1999)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, weight_grams, price, variant_type, is_available, display_order)
    VALUES
        (v_prod_id, '1000g', 'كيلو كامل (1kg)', '1kg', 1000, 640.00, 'weight', true, 1),
        (v_prod_id, '500g', 'نصف كيلو (500g)', '500g', 500, 320.00, 'weight', true, 2),
        (v_prod_id, '250g', 'ربع كيلو (250g)', '250g', 250, 160.00, 'weight', true, 3),
        (v_prod_id, '150g', '150 جرام', '150g', 150, 96.00, 'weight', true, 4);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, roast_level, flavor_notes, badge_label, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('blend-el-kaif-el-mawzoon', (SELECT id FROM public.categories WHERE slug = 'el-dok-blends'), 'توليفة الكيف الموزون', 'The Balanced Blend', 'كافيين موزون، وسط وقوام موزون ومرارة متوسطة.', 'Balanced caffeine, medium body & moderate bitterness.', '/images/blends/blend-el-kaif-el-mawzoon.jpg', 'تحميص متوسط متزن', ARRAY['كافيين موزون', 'قوام متوسط', 'مرارة متوسطة'], 'الأكثر توازناً', 'beans', true, true, true, true, 1998)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, weight_grams, price, variant_type, is_available, display_order)
    VALUES
        (v_prod_id, '1000g', 'كيلو كامل (1kg)', '1kg', 1000, 720.00, 'weight', true, 1),
        (v_prod_id, '500g', 'نصف كيلو (500g)', '500g', 500, 360.00, 'weight', true, 2),
        (v_prod_id, '250g', 'ربع كيلو (250g)', '250g', 250, 180.00, 'weight', true, 3),
        (v_prod_id, '150g', '150 جرام', '150g', 150, 108.00, 'weight', true, 4);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, roast_level, flavor_notes, badge_label, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('blend-kaif-el-nokhba', (SELECT id FROM public.categories WHERE slug = 'el-dok-blends'), 'توليفة كيف النخبة', 'The Elite Blend', 'نسبة أرابيكا عالية — حموضة واضحة وطعم خرافي وشهي وقوام أخف.', 'High Arabica — vibrant acidity, phenomenal taste, lighter body.', '/images/blends/blend-kaif-el-nokhba.jpg', 'تحميص أرابيكا فاخر', ARRAY['أرابيكا عالية', 'حموضة واضحة', 'قوام أخف'], 'VIP', 'beans', true, true, true, true, 1997)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, weight_grams, price, variant_type, is_available, display_order)
    VALUES
        (v_prod_id, '1000g', 'كيلو كامل (1kg)', '1kg', 1000, 960.00, 'weight', true, 1),
        (v_prod_id, '500g', 'نصف كيلو (500g)', '500g', 500, 480.00, 'weight', true, 2),
        (v_prod_id, '250g', 'ربع كيلو (250g)', '250g', 250, 240.00, 'weight', true, 3),
        (v_prod_id, '150g', '150 جرام', '150g', 150, 144.00, 'weight', true, 4);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('classic-fizz', (SELECT id FROM public.categories WHERE slug = 'fizz-drinks'), 'Classic Fizz', 'Classic Fizz', 'محضّر طازجاً من قسم مشروبات غازية في بار DR''s Coffee.', 'Freshly prepared from our Fizz Drinks menu at DR''s Coffee Bar.', '/images/menu/classic-fizz.png', 'cold_drinks', false, false, true, true, 996)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 65.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('strawberry-fizz', (SELECT id FROM public.categories WHERE slug = 'fizz-drinks'), 'Strawberry Fizz', 'Strawberry Fizz', 'محضّر طازجاً من قسم مشروبات غازية في بار DR''s Coffee.', 'Freshly prepared from our Fizz Drinks menu at DR''s Coffee Bar.', '/images/menu/strawberry-fizz.png', 'cold_drinks', false, false, true, true, 995)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 70.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('mango-fizz', (SELECT id FROM public.categories WHERE slug = 'fizz-drinks'), 'Mango Fizz', 'Mango Fizz', 'محضّر طازجاً من قسم مشروبات غازية في بار DR''s Coffee.', 'Freshly prepared from our Fizz Drinks menu at DR''s Coffee Bar.', '/images/menu/mango-fizz.png', 'cold_drinks', false, false, true, true, 994)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 70.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('pineapple-fizz', (SELECT id FROM public.categories WHERE slug = 'fizz-drinks'), 'Pineapple Fizz', 'Pineapple Fizz', 'محضّر طازجاً من قسم مشروبات غازية في بار DR''s Coffee.', 'Freshly prepared from our Fizz Drinks menu at DR''s Coffee Bar.', '/images/menu/pineapple-fizz.png', 'cold_drinks', false, false, true, true, 993)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 70.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('hot-chocolate', (SELECT id FROM public.categories WHERE slug = 'hot-drinks'), 'هوت شوكليت', 'Hot Chocolate', 'محضّر طازجاً من قسم مشروبات ساخنة في بار DR''s Coffee.', 'Freshly prepared from our Hot Drinks menu at DR''s Coffee Bar.', '/images/menu/hot-chocolate.png', 'hot_drinks', false, false, true, true, 992)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 70.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('hot-chocolate-marshmallow', (SELECT id FROM public.categories WHERE slug = 'hot-drinks'), 'هوت شوكليت بالمارشميلو', 'Hot Chocolate Marshmallow', 'محضّر طازجاً من قسم مشروبات ساخنة في بار DR''s Coffee.', 'Freshly prepared from our Hot Drinks menu at DR''s Coffee Bar.', '/images/menu/hot-chocolate-marshmallow.png', 'hot_drinks', false, false, true, true, 991)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 85.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('strawberry-hot-chocolate', (SELECT id FROM public.categories WHERE slug = 'hot-drinks'), 'ستروبري هوت شوكليت', 'Strawberry Hot Chocolate', 'محضّر طازجاً من قسم مشروبات ساخنة في بار DR''s Coffee.', 'Freshly prepared from our Hot Drinks menu at DR''s Coffee Bar.', '/images/menu/strawberry-hot-chocolate.png', 'hot_drinks', false, false, true, true, 990)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 85.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('hot-cider', (SELECT id FROM public.categories WHERE slug = 'hot-drinks'), 'هوت سيدر', 'Hot Cider', 'محضّر طازجاً من قسم مشروبات ساخنة في بار DR''s Coffee.', 'Freshly prepared from our Hot Drinks menu at DR''s Coffee Bar.', '/images/menu/hot-cider.png', 'hot_drinks', false, false, true, true, 989)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 50.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('honey-cider', (SELECT id FROM public.categories WHERE slug = 'hot-drinks'), 'هوني سيدر', 'Honey Cider', 'محضّر طازجاً من قسم مشروبات ساخنة في بار DR''s Coffee.', 'Freshly prepared from our Hot Drinks menu at DR''s Coffee Bar.', '/images/menu/honey-cider.png', 'hot_drinks', false, false, true, true, 988)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 60.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('pineapple-cider', (SELECT id FROM public.categories WHERE slug = 'hot-drinks'), 'باينابل سيدر', 'Pineapple Cider', 'محضّر طازجاً من قسم مشروبات ساخنة في بار DR''s Coffee.', 'Freshly prepared from our Hot Drinks menu at DR''s Coffee Bar.', '/images/menu/pineapple-cider.png', 'hot_drinks', false, false, true, true, 987)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 50.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('white-hot-chocolate', (SELECT id FROM public.categories WHERE slug = 'hot-drinks'), 'وايت هوت شوكليت', 'White Hot Chocolate', 'محضّر طازجاً من قسم مشروبات ساخنة في بار DR''s Coffee.', 'Freshly prepared from our Hot Drinks menu at DR''s Coffee Bar.', '/images/menu/white-hot-chocolate.png', 'hot_drinks', false, false, true, true, 986)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 70.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('dark-hot-chocolate', (SELECT id FROM public.categories WHERE slug = 'hot-drinks'), 'دارك هوت شوكليت', 'Dark Hot Chocolate', 'محضّر طازجاً من قسم مشروبات ساخنة في بار DR''s Coffee.', 'Freshly prepared from our Hot Drinks menu at DR''s Coffee Bar.', '/images/menu/dark-hot-chocolate.png', 'hot_drinks', false, false, true, true, 985)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 70.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('dark-chocolate', (SELECT id FROM public.categories WHERE slug = 'hot-drinks'), 'دارك شوكليت', 'Dark Chocolate', 'محضّر طازجاً من قسم مشروبات ساخنة في بار DR''s Coffee.', 'Freshly prepared from our Hot Drinks menu at DR''s Coffee Bar.', '/images/menu/dark-chocolate.png', 'hot_drinks', false, false, true, true, 984)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 70.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('iced-latte', (SELECT id FROM public.categories WHERE slug = 'iced-latte-collection'), 'لاتيه', 'Iced Latte', 'محضّر طازجاً من قسم مجموعة الآيس لاتيه في بار DR''s Coffee.', 'Freshly prepared from our Iced Latte Collection menu at DR''s Coffee Bar.', '/images/menu/iced-latte.png', 'cold_drinks', false, false, true, true, 983)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 85.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('iced-spanish-latte', (SELECT id FROM public.categories WHERE slug = 'iced-latte-collection'), 'سبانيش لاتيه', 'Iced Spanish Latte', 'محضّر طازجاً من قسم مجموعة الآيس لاتيه في بار DR''s Coffee.', 'Freshly prepared from our Iced Latte Collection menu at DR''s Coffee Bar.', '/images/menu/iced-spanish-latte.png', 'cold_drinks', false, false, true, true, 982)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 90.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('iced-pistachio-latte', (SELECT id FROM public.categories WHERE slug = 'iced-latte-collection'), 'بيستاشيو لاتيه', 'Iced Pistachio Latte', 'محضّر طازجاً من قسم مجموعة الآيس لاتيه في بار DR''s Coffee.', 'Freshly prepared from our Iced Latte Collection menu at DR''s Coffee Bar.', '/images/menu/iced-pistachio-latte.png', 'cold_drinks', false, false, true, true, 981)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 95.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('iced-colada-latte', (SELECT id FROM public.categories WHERE slug = 'iced-latte-collection'), 'كولادا لاتيه', 'Iced Colada Latte', 'محضّر طازجاً من قسم مجموعة الآيس لاتيه في بار DR''s Coffee.', 'Freshly prepared from our Iced Latte Collection menu at DR''s Coffee Bar.', '/images/menu/iced-colada-latte.png', 'cold_drinks', false, false, true, true, 980)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 95.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('iced-flavored-latte', (SELECT id FROM public.categories WHERE slug = 'iced-latte-collection'), 'لاتيه نكهات', 'Iced Flavored Latte', 'محضّر طازجاً من قسم مجموعة الآيس لاتيه في بار DR''s Coffee.', 'Freshly prepared from our Iced Latte Collection menu at DR''s Coffee Bar.', '/images/menu/iced-flavored-latte.png', 'cold_drinks', false, false, true, true, 979)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 95.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('iced-golden-lotus-latte', (SELECT id FROM public.categories WHERE slug = 'iced-latte-collection'), 'لوتس الذهبي', 'Iced Golden Lotus Latte', 'محضّر طازجاً من قسم مجموعة الآيس لاتيه في بار DR''s Coffee.', 'Freshly prepared from our Iced Latte Collection menu at DR''s Coffee Bar.', '/images/menu/iced-golden-lotus-latte.png', 'cold_drinks', false, false, true, true, 978)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 95.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('hot-latte', (SELECT id FROM public.categories WHERE slug = 'hot-latte'), 'لاتيه', 'Hot Latte', 'محضّر طازجاً من قسم لاتيه ساخن في بار DR''s Coffee.', 'Freshly prepared from our Hot Latte menu at DR''s Coffee Bar.', '/images/menu/hot-latte.png', 'hot_drinks', false, false, true, true, 977)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 80.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('hot-spanish-latte', (SELECT id FROM public.categories WHERE slug = 'hot-latte'), 'سبانيش لاتيه', 'Hot Spanish Latte', 'محضّر طازجاً من قسم لاتيه ساخن في بار DR''s Coffee.', 'Freshly prepared from our Hot Latte menu at DR''s Coffee Bar.', '/images/menu/hot-spanish-latte.png', 'hot_drinks', false, false, true, true, 976)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 85.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('hot-caramel-latte', (SELECT id FROM public.categories WHERE slug = 'hot-latte'), 'كراميل لاتيه', 'Hot Caramel Latte', 'محضّر طازجاً من قسم لاتيه ساخن في بار DR''s Coffee.', 'Freshly prepared from our Hot Latte menu at DR''s Coffee Bar.', '/images/menu/hot-caramel-latte.png', 'hot_drinks', false, false, true, true, 975)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 90.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('hot-vanilla-latte', (SELECT id FROM public.categories WHERE slug = 'hot-latte'), 'فانيليا لاتيه', 'Hot Vanilla Latte', 'محضّر طازجاً من قسم لاتيه ساخن في بار DR''s Coffee.', 'Freshly prepared from our Hot Latte menu at DR''s Coffee Bar.', '/images/menu/hot-vanilla-latte.png', 'hot_drinks', false, false, true, true, 974)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 90.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('hot-hazelnut-latte', (SELECT id FROM public.categories WHERE slug = 'hot-latte'), 'بندق لاتيه', 'Hot Hazelnut Latte', 'محضّر طازجاً من قسم لاتيه ساخن في بار DR''s Coffee.', 'Freshly prepared from our Hot Latte menu at DR''s Coffee Bar.', '/images/menu/hot-hazelnut-latte.png', 'hot_drinks', false, false, true, true, 973)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 90.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('flat-white', (SELECT id FROM public.categories WHERE slug = 'coffee-and-milk'), 'فلات وايت', 'Flat White', 'محضّر طازجاً من قسم قهوة وحليب في بار DR''s Coffee.', 'Freshly prepared from our Coffee & Milk menu at DR''s Coffee Bar.', '/images/menu/flat-white.png', 'hot_drinks', false, false, true, true, 972)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 75.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('cortado', (SELECT id FROM public.categories WHERE slug = 'coffee-and-milk'), 'كورتادو', 'Cortado', 'محضّر طازجاً من قسم قهوة وحليب في بار DR''s Coffee.', 'Freshly prepared from our Coffee & Milk menu at DR''s Coffee Bar.', '/images/menu/cortado.png', 'hot_drinks', false, false, true, true, 971)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 70.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('mocha', (SELECT id FROM public.categories WHERE slug = 'coffee-and-milk'), 'موكا', 'Mocha', 'محضّر طازجاً من قسم قهوة وحليب في بار DR''s Coffee.', 'Freshly prepared from our Coffee & Milk menu at DR''s Coffee Bar.', '/images/menu/mocha.png', 'hot_drinks', false, false, true, true, 970)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 90.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('cafe-au-lait', (SELECT id FROM public.categories WHERE slug = 'coffee-and-milk'), 'كافيه أوليه', 'Cafe Au Lait', 'محضّر طازجاً من قسم قهوة وحليب في بار DR''s Coffee.', 'Freshly prepared from our Coffee & Milk menu at DR''s Coffee Bar.', '/images/menu/cafe-au-lait.png', 'hot_drinks', false, false, true, true, 969)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 80.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('vienna-coffee', (SELECT id FROM public.categories WHERE slug = 'coffee-and-milk'), 'فيينا كوفي', 'Vienna Coffee', 'محضّر طازجاً من قسم قهوة وحليب في بار DR''s Coffee.', 'Freshly prepared from our Coffee & Milk menu at DR''s Coffee Bar.', '/images/menu/vienna-coffee.png', 'hot_drinks', false, false, true, true, 968)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 80.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('white-mocha', (SELECT id FROM public.categories WHERE slug = 'coffee-and-milk'), 'وايت موكا', 'White Mocha', 'محضّر طازجاً من قسم قهوة وحليب في بار DR''s Coffee.', 'Freshly prepared from our Coffee & Milk menu at DR''s Coffee Bar.', '/images/menu/white-mocha.png', 'hot_drinks', false, false, true, true, 967)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 90.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('dark-mocha', (SELECT id FROM public.categories WHERE slug = 'coffee-and-milk'), 'دارك موكا', 'Dark Mocha', 'محضّر طازجاً من قسم قهوة وحليب في بار DR''s Coffee.', 'Freshly prepared from our Coffee & Milk menu at DR''s Coffee Bar.', '/images/menu/dark-mocha.png', 'hot_drinks', false, false, true, true, 966)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 90.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('cinnamon-white-mocha', (SELECT id FROM public.categories WHERE slug = 'coffee-and-milk'), 'وايت موكا بالقرفة', 'Cinnamon White Mocha', 'محضّر طازجاً من قسم قهوة وحليب في بار DR''s Coffee.', 'Freshly prepared from our Coffee & Milk menu at DR''s Coffee Bar.', '/images/menu/cinnamon-white-mocha.png', 'hot_drinks', false, false, true, true, 965)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 90.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('kiwi-pineapple-lemon-refresher', (SELECT id FROM public.categories WHERE slug = 'refreshers'), 'Kiwi Pineapple Lemon', 'Kiwi Pineapple Lemon', 'محضّر طازجاً من قسم المجموعة المنعشة في بار DR''s Coffee.', 'Freshly prepared from our Refreshers menu at DR''s Coffee Bar.', '/images/menu/kiwi-pineapple-lemon-refresher.png', 'cold_drinks', false, false, true, true, 964)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 80.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('mango-passion-refresher', (SELECT id FROM public.categories WHERE slug = 'refreshers'), 'Mango Passion', 'Mango Passion', 'محضّر طازجاً من قسم المجموعة المنعشة في بار DR''s Coffee.', 'Freshly prepared from our Refreshers menu at DR''s Coffee Bar.', '/images/menu/mango-passion-refresher.png', 'cold_drinks', false, false, true, true, 963)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 80.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('apple-red-refresher', (SELECT id FROM public.categories WHERE slug = 'refreshers'), 'Apple Red', 'Apple Red', 'محضّر طازجاً من قسم المجموعة المنعشة في بار DR''s Coffee.', 'Freshly prepared from our Refreshers menu at DR''s Coffee Bar.', '/images/menu/apple-red-refresher.png', 'cold_drinks', false, false, true, true, 962)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 70.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('peach-mint-refresher', (SELECT id FROM public.categories WHERE slug = 'refreshers'), 'Peach Mint', 'Peach Mint', 'محضّر طازجاً من قسم المجموعة المنعشة في بار DR''s Coffee.', 'Freshly prepared from our Refreshers menu at DR''s Coffee Bar.', '/images/menu/peach-mint-refresher.png', 'cold_drinks', false, false, true, true, 961)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 70.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('turkish-coffee', (SELECT id FROM public.categories WHERE slug = 'arabic-turkish-coffee'), 'قهوة تركي', 'Turkish Coffee', 'محضّر طازجاً من قسم القهوة العربية والتركية في بار DR''s Coffee.', 'Freshly prepared from our Arabic & Turkish Coffee menu at DR''s Coffee Bar.', '/images/menu/turkish-coffee.png', 'hot_drinks', false, false, true, true, 960)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 30.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('double-turkish-coffee', (SELECT id FROM public.categories WHERE slug = 'arabic-turkish-coffee'), 'تركي دبل', 'Double Turkish Coffee', 'محضّر طازجاً من قسم القهوة العربية والتركية في بار DR''s Coffee.', 'Freshly prepared from our Arabic & Turkish Coffee menu at DR''s Coffee Bar.', '/images/menu/double-turkish-coffee.png', 'hot_drinks', false, false, true, true, 959)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 45.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('french-coffee', (SELECT id FROM public.categories WHERE slug = 'arabic-turkish-coffee'), 'قهوة فرنسية', 'French Coffee', 'محضّر طازجاً من قسم القهوة العربية والتركية في بار DR''s Coffee.', 'Freshly prepared from our Arabic & Turkish Coffee menu at DR''s Coffee Bar.', '/images/menu/french-coffee.png', 'hot_drinks', false, false, true, true, 958)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 55.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('flavored-turkish-coffee', (SELECT id FROM public.categories WHERE slug = 'arabic-turkish-coffee'), 'تركي نكهات', 'Flavored Turkish Coffee', 'محضّر طازجاً من قسم القهوة العربية والتركية في بار DR''s Coffee.', 'Freshly prepared from our Arabic & Turkish Coffee menu at DR''s Coffee Bar.', '/images/menu/flavored-turkish-coffee.png', 'hot_drinks', false, false, true, true, 957)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 40.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('flavored-french-coffee', (SELECT id FROM public.categories WHERE slug = 'arabic-turkish-coffee'), 'فرنسية نكهات', 'Flavored French Coffee', 'محضّر طازجاً من قسم القهوة العربية والتركية في بار DR''s Coffee.', 'Freshly prepared from our Arabic & Turkish Coffee menu at DR''s Coffee Bar.', '/images/menu/flavored-french-coffee.png', 'hot_drinks', false, false, true, true, 956)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 65.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('doctors-coffee', (SELECT id FROM public.categories WHERE slug = 'arabic-turkish-coffee'), 'قهوة الدكتور', 'Doctors Coffee', 'محضّر طازجاً من قسم القهوة العربية والتركية في بار DR''s Coffee.', 'Freshly prepared from our Arabic & Turkish Coffee menu at DR''s Coffee Bar.', '/images/menu/doctors-coffee.png', 'hot_drinks', false, false, true, true, 955)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 60.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('turkish-coffee-spiced', (SELECT id FROM public.categories WHERE slug = 'arabic-turkish-coffee'), 'قهوة تركي محوّج', 'Turkish Coffee Spiced', 'محضّر طازجاً من قسم القهوة العربية والتركية في بار DR''s Coffee.', 'Freshly prepared from our Arabic & Turkish Coffee menu at DR''s Coffee Bar.', '/images/menu/turkish-coffee-spiced.png', 'hot_drinks', false, false, true, true, 954)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 35.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('chocolate-cookies-frappe', (SELECT id FROM public.categories WHERE slug = 'frappe'), 'فرابيه شوكولاتة بالكوكيز', 'Chocolate Cookies Frappe', 'محضّر طازجاً من قسم الفرابيه في بار DR''s Coffee.', 'Freshly prepared from our Frappe menu at DR''s Coffee Bar.', '/images/menu/chocolate-cookies-frappe.png', 'cold_drinks', false, false, true, true, 953)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 95.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('lotus-frappe', (SELECT id FROM public.categories WHERE slug = 'frappe'), 'فرابيه لوتس', 'Lotus Frappe', 'محضّر طازجاً من قسم الفرابيه في بار DR''s Coffee.', 'Freshly prepared from our Frappe menu at DR''s Coffee Bar.', '/images/menu/lotus-frappe.png', 'cold_drinks', false, false, true, true, 952)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 90.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('oreo-frappe', (SELECT id FROM public.categories WHERE slug = 'frappe'), 'فرابيه أوريو', 'Oreo Frappe', 'محضّر طازجاً من قسم الفرابيه في بار DR''s Coffee.', 'Freshly prepared from our Frappe menu at DR''s Coffee Bar.', '/images/menu/oreo-frappe.png', 'cold_drinks', false, false, true, true, 951)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 95.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('pistachio-frappe', (SELECT id FROM public.categories WHERE slug = 'frappe'), 'فرابيه بيستاشيو', 'Pistachio Frappe', 'محضّر طازجاً من قسم الفرابيه في بار DR''s Coffee.', 'Freshly prepared from our Frappe menu at DR''s Coffee Bar.', '/images/menu/pistachio-frappe.png', 'cold_drinks', false, false, true, true, 950)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 90.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('cappuccino', (SELECT id FROM public.categories WHERE slug = 'italian-family'), 'كابتشينو', 'Cappuccino', 'محضّر طازجاً من قسم العائلة الإيطالية في بار DR''s Coffee.', 'Freshly prepared from our Italian Family menu at DR''s Coffee Bar.', '/images/menu/cappuccino.png', 'hot_drinks', false, false, true, true, 949)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 75.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('italian-latte', (SELECT id FROM public.categories WHERE slug = 'italian-family'), 'لاتيه', 'Italian Latte', 'محضّر طازجاً من قسم العائلة الإيطالية في بار DR''s Coffee.', 'Freshly prepared from our Italian Family menu at DR''s Coffee Bar.', '/images/menu/italian-latte.png', 'hot_drinks', false, false, true, true, 948)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 80.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('macchiato', (SELECT id FROM public.categories WHERE slug = 'italian-family'), 'ماكياتو', 'Macchiato', 'محضّر طازجاً من قسم العائلة الإيطالية في بار DR''s Coffee.', 'Freshly prepared from our Italian Family menu at DR''s Coffee Bar.', '/images/menu/macchiato.png', 'hot_drinks', false, false, true, true, 947)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 65.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('caramel-macchiato', (SELECT id FROM public.categories WHERE slug = 'italian-family'), 'كراميل ماكياتو', 'Caramel Macchiato', 'محضّر طازجاً من قسم العائلة الإيطالية في بار DR''s Coffee.', 'Freshly prepared from our Italian Family menu at DR''s Coffee Bar.', '/images/menu/caramel-macchiato.png', 'hot_drinks', false, false, true, true, 946)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 90.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('affogato', (SELECT id FROM public.categories WHERE slug = 'italian-family'), 'أفوجاتو', 'Affogato', 'محضّر طازجاً من قسم العائلة الإيطالية في بار DR''s Coffee.', 'Freshly prepared from our Italian Family menu at DR''s Coffee Bar.', '/images/menu/affogato.png', 'hot_drinks', false, false, true, true, 945)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 85.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('tea', (SELECT id FROM public.categories WHERE slug = 'herbs-and-tea'), 'شاي', 'Tea', 'محضّر طازجاً من قسم الأعشاب والشاي في بار DR''s Coffee.', 'Freshly prepared from our Herbs & Tea menu at DR''s Coffee Bar.', '/images/menu/tea.png', 'hot_drinks', false, false, true, true, 944)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 15.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('ahmed-tea', (SELECT id FROM public.categories WHERE slug = 'herbs-and-tea'), 'Ahmad Tea', 'Ahmad Tea', 'محضّر طازجاً من قسم الأعشاب والشاي في بار DR''s Coffee.', 'Freshly prepared from our Herbs & Tea menu at DR''s Coffee Bar.', '/images/menu/ahmed-tea.png', 'hot_drinks', false, false, true, true, 943)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 30.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('anise-tea', (SELECT id FROM public.categories WHERE slug = 'herbs-and-tea'), 'يانسون', 'Anise Tea', 'محضّر طازجاً من قسم الأعشاب والشاي في بار DR''s Coffee.', 'Freshly prepared from our Herbs & Tea menu at DR''s Coffee Bar.', '/images/menu/anise-tea.png', 'hot_drinks', false, false, true, true, 942)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 15.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('mint-tea', (SELECT id FROM public.categories WHERE slug = 'herbs-and-tea'), 'نعناع', 'Mint Tea', 'محضّر طازجاً من قسم الأعشاب والشاي في بار DR''s Coffee.', 'Freshly prepared from our Herbs & Tea menu at DR''s Coffee Bar.', '/images/menu/mint-tea.png', 'hot_drinks', false, false, true, true, 941)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 15.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('cinnamon-tea', (SELECT id FROM public.categories WHERE slug = 'herbs-and-tea'), 'قرفة', 'Cinnamon Tea', 'محضّر طازجاً من قسم الأعشاب والشاي في بار DR''s Coffee.', 'Freshly prepared from our Herbs & Tea menu at DR''s Coffee Bar.', '/images/menu/cinnamon-tea.png', 'hot_drinks', false, false, true, true, 940)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 15.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('hibiscus-tea', (SELECT id FROM public.categories WHERE slug = 'herbs-and-tea'), 'كركديه', 'Hibiscus Tea', 'محضّر طازجاً من قسم الأعشاب والشاي في بار DR''s Coffee.', 'Freshly prepared from our Herbs & Tea menu at DR''s Coffee Bar.', '/images/menu/hibiscus-tea.png', 'hot_drinks', false, false, true, true, 939)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 20.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('lemon-honey-ginger', (SELECT id FROM public.categories WHERE slug = 'herbs-and-tea'), 'ليمون وعسل وزنجبيل', 'Lemon Honey Ginger', 'محضّر طازجاً من قسم الأعشاب والشاي في بار DR''s Coffee.', 'Freshly prepared from our Herbs & Tea menu at DR''s Coffee Bar.', '/images/menu/lemon-honey-ginger.png', 'hot_drinks', false, false, true, true, 938)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 25.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('clove-tea', (SELECT id FROM public.categories WHERE slug = 'herbs-and-tea'), 'شاي بالقرنفل', 'Clove Tea', 'محضّر طازجاً من قسم الأعشاب والشاي في بار DR''s Coffee.', 'Freshly prepared from our Herbs & Tea menu at DR''s Coffee Bar.', '/images/menu/clove-tea.png', 'hot_drinks', false, false, true, true, 937)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 15.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('cold-brew', (SELECT id FROM public.categories WHERE slug = 'espresso-bar'), 'Cold Brew', 'Cold Brew', 'محضّر طازجاً من قسم الإسبريسو في بار DR''s Coffee.', 'Freshly prepared from our Espresso menu at DR''s Coffee Bar.', '/images/menu/cold-brew.png', 'drinks', false, false, true, true, 936)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 85.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('espresso', (SELECT id FROM public.categories WHERE slug = 'espresso-bar'), 'إسبريسو', 'Espresso', 'محضّر طازجاً من قسم الإسبريسو في بار DR''s Coffee.', 'Freshly prepared from our Espresso menu at DR''s Coffee Bar.', '/images/menu/espresso.png', 'drinks', false, false, true, true, 935)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 45.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('double-espresso', (SELECT id FROM public.categories WHERE slug = 'espresso-bar'), 'إسبريسو دبل', 'Double Espresso', 'محضّر طازجاً من قسم الإسبريسو في بار DR''s Coffee.', 'Freshly prepared from our Espresso menu at DR''s Coffee Bar.', '/images/menu/double-espresso.png', 'drinks', false, false, true, true, 934)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 65.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('ristretto', (SELECT id FROM public.categories WHERE slug = 'espresso-bar'), 'ريستريتو', 'Ristretto', 'محضّر طازجاً من قسم الإسبريسو في بار DR''s Coffee.', 'Freshly prepared from our Espresso menu at DR''s Coffee Bar.', '/images/menu/ristretto.png', 'drinks', false, false, true, true, 933)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 65.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('lungo', (SELECT id FROM public.categories WHERE slug = 'espresso-bar'), 'لونجو', 'Lungo', 'محضّر طازجاً من قسم الإسبريسو في بار DR''s Coffee.', 'Freshly prepared from our Espresso menu at DR''s Coffee Bar.', '/images/menu/lungo.png', 'drinks', false, false, true, true, 932)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 65.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('americano', (SELECT id FROM public.categories WHERE slug = 'espresso-bar'), 'أمريكانو', 'Americano', 'محضّر طازجاً من قسم الإسبريسو في بار DR''s Coffee.', 'Freshly prepared from our Espresso menu at DR''s Coffee Bar.', '/images/menu/americano.png', 'drinks', false, false, true, true, 931)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 75.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('v60-iced-pour-over', (SELECT id FROM public.categories WHERE slug = 'espresso-bar'), 'V60', 'V60', 'محضّر طازجاً من قسم الإسبريسو في بار DR''s Coffee.', 'Freshly prepared from our Espresso menu at DR''s Coffee Bar.', '/images/menu/v60-iced-pour-over.png', 'drinks', false, false, true, true, 930)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 120.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('siphon-coffee', (SELECT id FROM public.categories WHERE slug = 'espresso-bar'), 'Siphon Coffee', 'Siphon Coffee', 'محضّر طازجاً من قسم الإسبريسو في بار DR''s Coffee.', 'Freshly prepared from our Espresso menu at DR''s Coffee Bar.', '/images/menu/siphon-coffee.png', 'drinks', false, false, true, true, 929)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 130.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('orange-espresso', (SELECT id FROM public.categories WHERE slug = 'espresso-bar'), 'Orange Espresso', 'Orange Espresso', 'محضّر طازجاً من قسم الإسبريسو في بار DR''s Coffee.', 'Freshly prepared from our Espresso menu at DR''s Coffee Bar.', '/images/menu/orange-espresso.png', 'drinks', false, false, true, true, 928)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 70.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('the-lab-signature', (SELECT id FROM public.categories WHERE slug = 'doctors-creations'), 'اللاب', 'The Lab Signature', 'محضّر طازجاً من قسم ابتكارات الدكتور في بار DR''s Coffee.', 'Freshly prepared from our Doctor''s Creations menu at DR''s Coffee Bar.', '/images/menu/the-lab-signature.png', 'drinks', true, true, true, true, 927)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 90.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('remedy-signature', (SELECT id FROM public.categories WHERE slug = 'doctors-creations'), 'ريميدي', 'Remedy Signature', 'محضّر طازجاً من قسم ابتكارات الدكتور في بار DR''s Coffee.', 'Freshly prepared from our Doctor''s Creations menu at DR''s Coffee Bar.', '/images/menu/remedy-signature.png', 'drinks', false, false, true, true, 926)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 85.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('immunity-boost-signature', (SELECT id FROM public.categories WHERE slug = 'doctors-creations'), 'إميونيتي بوست', 'Immunity Boost Signature', 'محضّر طازجاً من قسم ابتكارات الدكتور في بار DR''s Coffee.', 'Freshly prepared from our Doctor''s Creations menu at DR''s Coffee Bar.', '/images/menu/immunity-boost-signature.png', 'drinks', false, false, true, true, 925)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 95.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('doctors-latte-signature', (SELECT id FROM public.categories WHERE slug = 'doctors-creations'), 'لاتيه الدكتور', 'Doctors Latte Signature', 'محضّر طازجاً من قسم ابتكارات الدكتور في بار DR''s Coffee.', 'Freshly prepared from our Doctor''s Creations menu at DR''s Coffee Bar.', '/images/menu/doctors-latte-signature.png', 'drinks', true, true, true, true, 924)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 95.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('yaman-cloud', (SELECT id FROM public.categories WHERE slug = 'doctors-creations'), 'يامن كلاود', 'Yaman Cloud', 'محضّر طازجاً من قسم ابتكارات الدكتور في بار DR''s Coffee.', 'Freshly prepared from our Doctor''s Creations menu at DR''s Coffee Bar.', '/images/menu/yaman-cloud.png', 'drinks', false, false, true, true, 923)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 90.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('doctors-raf-coffee', (SELECT id FROM public.categories WHERE slug = 'doctors-creations'), 'راف كوفي الدكتور', 'Doctors Raf Coffee', 'محضّر طازجاً من قسم ابتكارات الدكتور في بار DR''s Coffee.', 'Freshly prepared from our Doctor''s Creations menu at DR''s Coffee Bar.', '/images/menu/doctors-raf-coffee.png', 'drinks', false, false, true, true, 922)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 85.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('pistachio-cloud', (SELECT id FROM public.categories WHERE slug = 'doctors-creations'), 'بيستاشيو كلاود', 'Pistachio Cloud', 'محضّر طازجاً من قسم ابتكارات الدكتور في بار DR''s Coffee.', 'Freshly prepared from our Doctor''s Creations menu at DR''s Coffee Bar.', '/images/menu/pistachio-cloud.png', 'drinks', true, true, true, true, 921)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 95.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('lotus-cloud', (SELECT id FROM public.categories WHERE slug = 'doctors-creations'), 'لوتس كلاود', 'Lotus Cloud', 'محضّر طازجاً من قسم ابتكارات الدكتور في بار DR''s Coffee.', 'Freshly prepared from our Doctor''s Creations menu at DR''s Coffee Bar.', '/images/menu/lotus-cloud.png', 'drinks', false, false, true, true, 920)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 95.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('salted-caramel-mocha', (SELECT id FROM public.categories WHERE slug = 'doctors-creations'), 'سالتي كراميل موكا', 'Salted Caramel Mocha', 'محضّر طازجاً من قسم ابتكارات الدكتور في بار DR''s Coffee.', 'Freshly prepared from our Doctor''s Creations menu at DR''s Coffee Bar.', '/images/menu/salted-caramel-mocha.png', 'drinks', false, false, true, true, 919)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 90.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('hazelnut-praline', (SELECT id FROM public.categories WHERE slug = 'doctors-creations'), 'هازلنت برالين', 'Hazelnut Praline', 'محضّر طازجاً من قسم ابتكارات الدكتور في بار DR''s Coffee.', 'Freshly prepared from our Doctor''s Creations menu at DR''s Coffee Bar.', '/images/menu/hazelnut-praline.png', 'drinks', false, false, true, true, 918)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 90.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('matcha-latte', (SELECT id FROM public.categories WHERE slug = 'matcha'), 'ماتشا لاتيه', 'Matcha Latte', 'محضّر طازجاً من قسم الماتشا (Matcha) في بار DR''s Coffee.', 'Freshly prepared from our Matcha menu at DR''s Coffee Bar.', '/images/menu/matcha-latte.png', 'drinks', false, false, true, true, 917)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 95.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('iced-matcha-latte', (SELECT id FROM public.categories WHERE slug = 'matcha'), 'آيس ماتشا لاتيه', 'Iced Matcha Latte', 'محضّر طازجاً من قسم الماتشا (Matcha) في بار DR''s Coffee.', 'Freshly prepared from our Matcha menu at DR''s Coffee Bar.', '/images/menu/iced-matcha-latte.png', 'drinks', false, false, true, true, 916)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 95.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('strawberry-matcha', (SELECT id FROM public.categories WHERE slug = 'matcha'), 'ماتشا فراولة', 'Strawberry Matcha', 'محضّر طازجاً من قسم الماتشا (Matcha) في بار DR''s Coffee.', 'Freshly prepared from our Matcha menu at DR''s Coffee Bar.', '/images/menu/strawberry-matcha.png', 'drinks', false, false, true, true, 915)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 110.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('strawberry-matcha-latte', (SELECT id FROM public.categories WHERE slug = 'matcha'), 'ماتشا فراولة لاتيه', 'Strawberry Matcha Latte', 'محضّر طازجاً من قسم الماتشا (Matcha) في بار DR''s Coffee.', 'Freshly prepared from our Matcha menu at DR''s Coffee Bar.', '/images/menu/strawberry-matcha-latte.png', 'drinks', false, false, true, true, 914)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 125.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('lemon-mint-iced-tea', (SELECT id FROM public.categories WHERE slug = 'iced-tea-collection'), 'Lemon Mint Iced Tea', 'Lemon Mint Iced Tea', 'محضّر طازجاً من قسم الآيس تي (Iced Tea) في بار DR''s Coffee.', 'Freshly prepared from our Iced Tea menu at DR''s Coffee Bar.', '/images/menu/lemon-mint-iced-tea.png', 'cold_drinks', false, false, true, true, 913)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 70.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('blueberry-iced-tea', (SELECT id FROM public.categories WHERE slug = 'iced-tea-collection'), 'Blueberry Iced Tea', 'Blueberry Iced Tea', 'محضّر طازجاً من قسم الآيس تي (Iced Tea) في بار DR''s Coffee.', 'Freshly prepared from our Iced Tea menu at DR''s Coffee Bar.', '/images/menu/blueberry-iced-tea.png', 'cold_drinks', false, false, true, true, 912)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 75.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('strawberry-mint-lemonada-tea', (SELECT id FROM public.categories WHERE slug = 'iced-tea-collection'), 'Strawberry Mint Lemonade Tea', 'Strawberry Mint Lemonade Tea', 'محضّر طازجاً من قسم الآيس تي (Iced Tea) في بار DR''s Coffee.', 'Freshly prepared from our Iced Tea menu at DR''s Coffee Bar.', '/images/menu/strawberry-mint-lemonada-tea.png', 'cold_drinks', false, false, true, true, 911)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 75.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('blue-raspberry-iced-tea', (SELECT id FROM public.categories WHERE slug = 'iced-tea-collection'), 'Blue Raspberry', 'Blue Raspberry', 'محضّر طازجاً من قسم الآيس تي (Iced Tea) في بار DR''s Coffee.', 'Freshly prepared from our Iced Tea menu at DR''s Coffee Bar.', '/images/menu/blue-raspberry-iced-tea.png', 'cold_drinks', false, false, true, true, 910)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 75.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('cafe-bonbon', (SELECT id FROM public.categories WHERE slug = 'coffee-cultures'), 'كافيه بونبون', 'Cafe Bonbon', 'محضّر طازجاً من قسم ثقافات القهوة (Coffee Cultures) في بار DR''s Coffee.', 'Freshly prepared from our Coffee Cultures menu at DR''s Coffee Bar.', '/images/menu/cafe-bonbon.png', 'drinks', false, false, true, true, 909)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 80.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('cafe-con-panna', (SELECT id FROM public.categories WHERE slug = 'coffee-cultures'), 'كافيه كون بانا', 'Cafe Con Panna', 'محضّر طازجاً من قسم ثقافات القهوة (Coffee Cultures) في بار DR''s Coffee.', 'Freshly prepared from our Coffee Cultures menu at DR''s Coffee Bar.', '/images/menu/cafe-con-panna.png', 'drinks', false, false, true, true, 908)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 80.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('cafe-du-lait', (SELECT id FROM public.categories WHERE slug = 'coffee-cultures'), 'كافيه دو أوليه', 'Cafe Du Lait', 'محضّر طازجاً من قسم ثقافات القهوة (Coffee Cultures) في بار DR''s Coffee.', 'Freshly prepared from our Coffee Cultures menu at DR''s Coffee Bar.', '/images/menu/cafe-du-lait.png', 'drinks', false, false, true, true, 907)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 90.00, 'size', true, 1);

    INSERT INTO public.products (slug, category_id, name_ar, name_en, description_ar, description_en, image_url, product_type, is_featured, is_best_seller, is_published, is_active, display_priority)
    VALUES ('raf-coffee', (SELECT id FROM public.categories WHERE slug = 'coffee-cultures'), 'راف كوفي', 'Raf Coffee', 'محضّر طازجاً من قسم ثقافات القهوة (Coffee Cultures) في بار DR''s Coffee.', 'Freshly prepared from our Coffee Cultures menu at DR''s Coffee Bar.', '/images/menu/raf-coffee.png', 'drinks', false, false, true, true, 906)
    RETURNING id INTO v_prod_id;
    INSERT INTO public.product_variants (product_id, variant_key, label_ar, label_en, price, variant_type, is_available, display_order)
    VALUES (v_prod_id, 'standard', 'حجم قياسي', 'Standard', 80.00, 'size', true, 1);

END $$;
