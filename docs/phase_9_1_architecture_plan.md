# وثيقة التخطيط المعماري لقواعد البيانات والواجهة الخلفية (Phase 9.1)
**مشروع متجر DR's Coffee — مدينة السادات**  
**الحالة:** معتمدة بعد تطبيق قرارات العمل النهائية  
**النطاق:** تخطيط معماري فقط (Planning Only — Zero Code Modification)

---

## 1. القرارات الهندسية وقواعد العمل المعتمدة

تم تطبيق جميع قرارات العمل السبعة المعتمدة بصورة قاطعة في هذا المخطط:

1. **إطلاق الكتالوج بـ 10 أصناف بن مؤكدة فقط**:
   - إطلاق المتجر مقصور حصراً على أصناف حبوب البن الـ 10 المعتمدة والموثقة بالأسعار والأوزان (250g, 500g, 1000g).
   - تم استبعاد المشروبات الساخنة والباردة تماماً من القرارات المفتوحة؛ وتُضاف لاحقاً عند تزويدنا بالبيانات والوصفات والأسعار المعتمدة من إدارة المتجر.
2. **إلغاء الطلب عبر الهاتف فقط (Phone-Only Cancellation)**:
   - تم حذف ميزة الإلغاء الإلكتروني المحددة بـ 15 دقيقة نهائياً من كافة الصفحات والمسارات.
   - إذا رغب العميل في إلغاء الطلب، يتوجب عليه الاتصال هاتفياً بالمتجر مباشرة على رقم `01038314642`. وتغيير حالة الطلب إلى `cancelled` محصور فقط بمدير المتجر مع تسجيل سبب الإلغاء إجبارياً.
3. **حساب مشترك لتابلت الفرع مع تسجيل التدقيق للحساب**:
   - محطة تحضير القهوة بفرع ترافال مول تعمل بحساب موثق مشترك يحمل الدور المقيد `branch_tablet`.
   - يتم تسجيل كافة العمليات المنفذة من التابلت في سجل التدقيق (`order_status_history.changed_by_user_id`) باسم الحساب المشترك للتابلت (`branch_tablet`)، وليس باسم الموظف الفردي.
4. **التحقق من رقم الهاتف عبر مكالمة الفرع اليدوية**:
   - لا يوجد أي ربط مع بوابات OTP (سواء SMS أو WhatsApp).
   - التحقق من جدية الطلب وصحة الهاتف يتم عبر المكالمة الهاتفية المباشرة التي يجريها مدير المتجر مع العميل لتأكيد الطلب وحساب رسوم التوصيل.
5. **رسوم التوصيل والإجمالي `NULL` حتى التأكيد اليدوي**:
   - عند إنشاء الطلب وأثناء المراجعة، تكون قيمة `delivery_fee = NULL` وقيمة `total = NULL`.
   - واجهة المستخدم تعرض المجموع الفرعي `subtotal` مع ملاحظة *"سيتم تأكيد رسوم التوصيل هاتفياً من المتجر"*.
   - عند اتصال الإدارة بالعميل واعتماد الرسوم، تُسجل قيمة `delivery_fee`، ويُحسب الإجمالي تلقائياً: `total = subtotal + delivery_fee`.
6. **الدفع عند الاستلام فقط مع التمييز بين `unpaid` و `collected`**:
   - طريقة الدفع حصرية نقداً عند الاستلام (`payment_method = 'cod'`).
   - حالة الدفع تبدأ إجبارياً بـ `unpaid`، وتتحول حصراً إلى `collected` عند قيام مندوب التوصيل بتسليم الأوردر للعميل وتحصيل النقدية.
7. **تحديد معدل الطلبات بصيغة محايدة للمزود (Provider-Agnostic)**:
   - نظام تحديد معدل الطلبات (Rate Limiting) محايد لمزود الخدمة (يمكن تنفيذه بجدول عداد ذري في PostgreSQL أو عبر Redis أو Cloudflare KV).
   - استخدام Upstash خيار اختياري وليس إجبارياً.
   - **يُحظر تماماً استخدام التخزين في الذاكرة (In-Memory)** لمحدد المعدل في بيئة الإنتاج لعدم فعاليته عبر خوادم Next.js المتعددة وبيئات الـ Serverless.

---

## 2. مخطط علاقات الكيانات (Entity Relationship Diagram - ERD)

```mermaid
erDiagram
    categories ||--o{ products : "contains"
    products ||--|{ product_variants : "has"
    customers ||--o{ orders : "places"
    orders ||--|{ order_items : "includes"
    orders ||--o{ order_status_history : "records"
    products ||--o{ order_items : "referenced_in"
    product_variants ||--o{ order_items : "referenced_in"
    admin_roles }o--|| auth_users : "assigned_to"

    categories {
        uuid id PK
        text slug UK
        text name_ar
        text name_en
        text type
        integer display_order
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    products {
        uuid id PK
        text slug UK
        uuid category_id FK
        text name_ar
        text name_en
        text description_ar
        text description_en
        text image_url
        text roast_level
        text product_type
        boolean is_featured
        text badge_label
        boolean is_published
        timestamptz created_at
        timestamptz updated_at
    }

    product_variants {
        uuid id PK
        uuid product_id FK
        text variant_key
        text label_ar
        text label_en
        integer weight_grams
        integer size_ml
        numeric price
        boolean is_available
        integer display_order
        timestamptz created_at
        timestamptz updated_at
    }

    customers {
        uuid id PK
        text phone UK
        text full_name
        uuid auth_user_id FK
        text default_address
        timestamptz created_at
        timestamptz updated_at
    }

    orders {
        uuid id PK
        text order_number UK
        text tracking_token_hash UK
        uuid customer_id FK
        text customer_name_snapshot
        text customer_phone_snapshot
        text delivery_address
        text delivery_notes
        text status
        text payment_method
        text payment_status
        numeric subtotal
        numeric delivery_fee
        boolean delivery_fee_confirmed
        numeric total
        text admin_notes
        text cancellation_reason
        timestamptz confirmed_at
        timestamptz delivered_at
        timestamptz created_at
        timestamptz updated_at
    }

    order_items {
        uuid id PK
        uuid order_id FK
        uuid product_id FK
        uuid variant_id FK
        text product_name_ar_snapshot
        text product_name_en_snapshot
        text variant_key_snapshot
        text variant_label_ar_snapshot
        numeric unit_price_snapshot
        integer quantity
        numeric line_total
        timestamptz created_at
    }

    order_status_history {
        uuid id PK
        uuid order_id FK
        text from_status
        text to_status
        uuid changed_by_user_id FK
        text change_reason
        timestamptz created_at
    }

    admin_roles {
        uuid id PK
        uuid user_id FK
        text role
        text display_name
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    contact_messages {
        uuid id PK
        text sender_name
        text sender_phone
        text message_type
        text message_body
        text status
        timestamptz created_at
    }
```

---

## 3. مواصفات الجداول وقيود النزاهة

1. **`categories`**:
   - `id` (UUID PK), `slug` (TEXT UK), `name_ar`, `name_en`, `type` (CHECK 'beans', 'hot_drinks', 'cold_drinks'), `display_order`, `is_active`.
2. **`products`**:
   - إطلاق الكتالوج بـ **10 أصناف بن مؤكدة فقط**.
   - `id` (UUID PK), `slug` (TEXT UK), `category_id` (UUID FK), `name_ar`, `name_en`, `description_ar`, `description_en`, `image_url`, `roast_level`, `product_type`, `is_featured`, `badge_label`, `is_published`.
3. **`product_variants`**:
   - أوزان حبوب البن (250g, 500g, 1000g).
   - `id` (UUID PK), `product_id` (UUID FK CASCADE), `variant_key`, `label_ar`, `label_en`, `weight_grams`, `size_ml` (NULL حالياً), `price` (NUMERIC(10,2) CHECK >= 0), `is_available`, `display_order`. قيد: `UNIQUE (product_id, variant_key)`.
4. **`customers`**:
   - المعرف الأساسي هو رقم الهاتف المصري الموحد: `phone` (CHECK ~ '^01[0125][0-9]{8}$').
5. **`orders`**:
   - `payment_method`: `TEXT NOT NULL DEFAULT 'cod' CHECK (payment_method = 'cod')`.
   - `payment_status`: `TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'collected'))`.
   - `subtotal`: محسوب في الخادم وغير قابل للتلاعب.
   - `delivery_fee`: تبدأ بـ `NULL` وتظل `NULL` حتى يؤكدها المتجر هاتفياً.
   - `total`: تظل `NULL` حتى تأكيد رسوم التوصيل، وعندها تصبح `subtotal + delivery_fee`.
   - `tracking_token_hash`: ناتج تجزئة `SHA-256` لرمز تتبع عشوائي تشفيري ذو 256 بت لمنع هجمات التخمين.
6. **`order_items`**:
   - لقطات تاريخية ثابتة (`product_name_ar_snapshot`, `variant_key_snapshot`, `unit_price_snapshot`) لحفظ قيم المعاملات حتى لو تغيرت أسعار الكتالوج لاحقاً.
7. **`order_status_history`**:
   - سجل التغيرات؛ الحساب المسجل في `changed_by_user_id` عند التحديث من محطة الفرع هو الحساب المشترك `branch_tablet`.
8. **`admin_roles`**:
   - ربط المستخدمين بأدوار `super_admin`, `store_manager`, و `branch_tablet`.

---

## 4. دورة حياة الطلبات وقواعد التحويل

```mermaid
stateDiagram-v2
    [*] --> pending_review: العميل يقدم الطلب (delivery_fee = NULL, total = NULL, payment_status = 'unpaid')
    
    pending_review --> confirmed: مدير المتجر يتصل بالعميل ويعتمد رسوم التوصيل -> total = subtotal + delivery_fee
    pending_review --> cancelled: العميل يتصل بالمتجر للإلغاء / تعذر التواصل / هاتف خاطئ
    
    confirmed --> preparing: تابلت الفرع يبدأ التجهيز (يسجل بحساب branch_tablet المشترك)
    confirmed --> cancelled: العميل يتصل بالمتجر للإلغاء قبل خروج الشحنة
    
    preparing --> out_for_delivery: تسليم الشحنة لمندوب التوصيل
    preparing --> cancelled: سبب تشغيلي استثنائي يسجله مدير المتجر
    
    out_for_delivery --> delivered: المندوب يسلم الشحنة ويحصل النقدية -> payment_status = 'collected'
    out_for_delivery --> cancelled: تعذر التسليم / رفض العميل الاستلام
    
    delivered --> [*]
    cancelled --> [*]
```

---

## 5. حالة القرارات المعمارية

**جميع بنود العمل السبعة تم حسمها وتثبيتها بنسبة 100%:**
- لا توجد أي بنود معلقة أو قرارات مفتوحة تعيق الانتقال إلى مرحلة التنفيذ.
- الكتالوج محدد بـ 10 أصناف بن معتمدة.
- الإلغاء حصري عبر الهاتف (`01038314642`).
- التابلت يعمل بحساب مشترك مع تدقيق باسم الحساب.
- التحقق من الهاتف بمكالمة الفرع وبدون OTP.
- الرسوم والإجمالي `NULL` حتى التأكيد اليدوي.
- الدفع عند الاستلام مع التمييز بين `unpaid` و `collected`.
- محدد المعدل محايد ومستقل عن الذاكرة العشوائية.
