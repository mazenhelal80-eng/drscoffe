# DR's Coffee — Backend & Database Architecture Specification
**Document ID:** ARCH-DRS-09-01  
**Version:** 1.1.0 (Phase 9.1 Planning — Approved Decisions Applied)  
**Status:** Approved Architecture Specification  
**Target Environment:** Next.js 16 (App Router) + Supabase (PostgreSQL 15+, Auth, Storage, RLS)

---

## 1. Executive Overview & Scope Classification

This architecture specification designs the production database and backend architecture for **DR's Coffee (دكتورز كوفي)** in Sadat City, preparing the store for full backend integration without modifying any frontend code in this milestone.

### Requirement Classification & Status
All architectural parameters have been verified and confirmed:
1. **[CONFIRMED BUSINESS RULE] 10 Bean Products Launch**: The initial launch catalog consists strictly of the **10 verified coffee bean products**. Hot and cold drinks are completely removed from open decisions; they can be added in a future phase when verified recipe and pricing data are provided by the business.
2. **[CONFIRMED BUSINESS RULE] Cash on Delivery (COD) Only**: Online payments are not supported. `payment_method` is restricted to `'cod'`.
3. **[CONFIRMED BUSINESS RULE] Payment Status (`unpaid` vs `collected`)**: Orders start with `payment_status = 'unpaid'`. When the courier completes delivery at the customer's doorstep, payment status transitions to `'collected'`.
4. **[CONFIRMED BUSINESS RULE] Manual Delivery Fee Workflow**: `delivery_fee` remains `NULL` upon order placement and throughout initial review. `total` remains `NULL` until the delivery fee is manually confirmed by the store. Once the store calls the customer and confirms the delivery fee, `total` is computed as `subtotal + delivery_fee`.
5. **[CONFIRMED BUSINESS RULE] Phone Verification via Store Call**: Phone verification is performed exclusively through the manual phone call made by the store manager to confirm order details and delivery fees. No SMS or WhatsApp OTP integrations are used.
6. **[CONFIRMED BUSINESS RULE] Phone-Only Cancellation**: Customer order cancellation is strictly phone-only by calling the store (`01038314642`). No online cancellation controls exist on customer-facing pages.
7. **[CONFIRMED BUSINESS RULE] Shared Branch Tablet Account**: The in-store preparation tablet operates under one shared authenticated account with the restricted `branch_tablet` role. Audit logs identify the shared account (`branch_tablet`), not individual employees.
8. **[TECHNICAL REQUIREMENT] Provider-Agnostic Rate Limiting**: Production rate limiting must be provider-agnostic (e.g. database-backed atomic counter, distributed Redis, or edge key-value). Upstash is optional, not mandatory. In-memory production rate limiting is strictly prohibited.
9. **[TECHNICAL REQUIREMENT] Immutable Order Snapshots**: All items preserve historical product titles, variant keys, unit prices, and quantities at order creation time so catalog updates never alter historical orders.

---

## 2. Entity Relationship Diagram (ERD)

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

## 3. Database Schema Specification (Normalized PostgreSQL)

### 3.1. `categories`
Categorizes product offerings. Seeded initially with the three verified coffee bean categories.

| Column | PostgreSQL Type | Modifiers / Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Unique category identifier |
| `slug` | `TEXT` | `NOT NULL UNIQUE` | URL-safe slug (`blended-plain`, `pure-origin`, `mixed-blended`) |
| `name_ar` | `TEXT` | `NOT NULL` | Arabic display name |
| `name_en` | `TEXT` | `NOT NULL` | English display name |
| `type` | `TEXT` | `NOT NULL CHECK (type IN ('beans', 'hot_drinks', 'cold_drinks'))` | Category classification |
| `display_order` | `INTEGER` | `NOT NULL DEFAULT 0` | UI display order |
| `is_active` | `BOOLEAN` | `NOT NULL DEFAULT true` | Toggles category visibility |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Row creation timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Row update timestamp |

- **Indexes**:
  - `idx_categories_slug` on `(slug)`
  - `idx_categories_type_order` on `(type, display_order) WHERE is_active = true`

---

### 3.2. `products`
The core catalog item definition.

> **Catalog Scope Note:** The catalog launches with the **10 verified coffee bean products only**. Drinks are not seeded at launch and will be introduced when verified catalog data is provided by the business.

| Column | PostgreSQL Type | Modifiers / Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Product primary key |
| `slug` | `TEXT` | `NOT NULL UNIQUE` | Unique URL slug (e.g. `caffeine-blend`, `colombian`) |
| `category_id` | `UUID` | `NOT NULL REFERENCES categories(id) ON DELETE RESTRICT` | Parent category |
| `name_ar` | `TEXT` | `NOT NULL` | Official Arabic product name |
| `name_en` | `TEXT` | `NOT NULL` | English product name |
| `description_ar` | `TEXT` | `NOT NULL` | Verified Arabic description |
| `description_en` | `TEXT` | `NULL` | Optional English description |
| `image_url` | `TEXT` | `NOT NULL` | Storage URL or verified image path |
| `roast_level` | `TEXT` | `NULL` | Roast profile description (e.g. `تحميص داكن متوسط`) |
| `product_type` | `TEXT` | `NOT NULL CHECK (product_type IN ('beans', 'hot_drinks', 'cold_drinks'))` | Type discriminator (initially `'beans'`) |
| `is_featured` | `BOOLEAN` | `NOT NULL DEFAULT false` | Shown in homepage featured section |
| `badge_label` | `TEXT` | `NULL` | Badge callout (`VIP`, `توقيع الدكتور`, etc.) |
| `is_published` | `BOOLEAN` | `NOT NULL DEFAULT true` | Controls catalog publishing |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Timestamp |

- **Indexes**:
  - `idx_products_slug` on `(slug)`
  - `idx_products_category_published` on `(category_id, is_published)`
  - `idx_products_featured` on `(is_featured) WHERE is_published = true`

---

### 3.3. `product_variants`
Manages weight sizes for coffee beans (`250g`, `500g`, `1000g`) and future serving sizes.

| Column | PostgreSQL Type | Modifiers / Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Variant primary key |
| `product_id` | `UUID` | `NOT NULL REFERENCES products(id) ON DELETE CASCADE` | Parent product |
| `variant_key` | `TEXT` | `NOT NULL` | Key (`250g`, `500g`, `1000g`) |
| `label_ar` | `TEXT` | `NOT NULL` | Arabic label (e.g. `ربع كيلو (250g)`) |
| `label_en` | `TEXT` | `NOT NULL` | English label (e.g. `250g`) |
| `weight_grams` | `INTEGER` | `NULL CHECK (weight_grams > 0)` | Weight in grams (250, 500, 1000 for beans) |
| `size_ml` | `INTEGER` | `NULL CHECK (size_ml > 0)` | Volume in ml (reserved for future drinks) |
| `price` | `NUMERIC(10, 2)` | `NOT NULL CHECK (price >= 0)` | Official price in EGP (ج.م) |
| `is_available` | `BOOLEAN` | `NOT NULL DEFAULT true` | Variant stock availability |
| `display_order` | `INTEGER` | `NOT NULL DEFAULT 0` | UI sort index |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Timestamp |

- **Constraints**:
  - `UNIQUE (product_id, variant_key)`
- **Indexes**:
  - `idx_variants_product_avail` on `(product_id, is_available)`

---

### 3.4. `customers`
Customer entity identified primarily by Egyptian mobile phone number.

| Column | PostgreSQL Type | Modifiers / Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Customer primary key |
| `phone` | `TEXT` | `NOT NULL UNIQUE CHECK (phone ~ '^01[0125][0-9]{8}$')` | Normalized 11-digit Egyptian mobile number |
| `full_name` | `TEXT` | `NOT NULL` | Customer name |
| `auth_user_id` | `UUID` | `NULL REFERENCES auth.users(id) ON DELETE SET NULL` | Linked auth account (future customer accounts) |
| `default_address` | `TEXT` | `NULL` | Most recent Sadat City delivery address |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Registration timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Timestamp |

- **Indexes**:
  - `idx_customers_phone` on `(phone)`
  - `idx_customers_auth_user` on `(auth_user_id)`

---

### 3.5. `orders`
Order header capturing checkout data, manual delivery fee workflow, and snapshot integrity.

| Column | PostgreSQL Type | Modifiers / Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Order internal ID |
| `order_number` | `TEXT` | `NOT NULL UNIQUE` | Friendly identifier (e.g. `DRS-202611-0012`) |
| `tracking_token_hash`| `TEXT` | `NOT NULL UNIQUE` | SHA-256 hash of high-entropy tracking token |
| `customer_id` | `UUID` | `NOT NULL REFERENCES customers(id) ON DELETE RESTRICT`| Linked customer |
| `customer_name_snapshot` | `TEXT` | `NOT NULL` | Full customer name at checkout time |
| `customer_phone_snapshot`| `TEXT` | `NOT NULL` | Phone number at checkout time |
| `delivery_address` | `TEXT` | `NOT NULL` | Full Sadat City address |
| `delivery_notes` | `TEXT` | `NULL` | Customer instructions or grind request |
| `status` | `TEXT` | `NOT NULL DEFAULT 'pending_review' CHECK (status IN ('pending_review', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'))` | Lifecycle state |
| `payment_method` | `TEXT` | `NOT NULL DEFAULT 'cod' CHECK (payment_method = 'cod')` | **Cash on Delivery ONLY** |
| `payment_status` | `TEXT` | `NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'collected'))`| **Unpaid until courier collects cash** |
| `subtotal` | `NUMERIC(10, 2)`| `NOT NULL CHECK (subtotal >= 0)` | Recalculated server-side item sum |
| `delivery_fee` | `NUMERIC(10, 2)`| `NULL CHECK (delivery_fee IS NULL OR delivery_fee >= 0)` | **NULL until confirmed by store phone call** |
| `delivery_fee_confirmed` | `BOOLEAN` | `NOT NULL DEFAULT false` | Set true when store confirms fee |
| `total` | `NUMERIC(10, 2)`| `NULL CHECK (total IS NULL OR total >= subtotal)` | **NULL until delivery fee confirmed**, then `subtotal + delivery_fee` |
| `admin_notes` | `TEXT` | `NULL` | Internal notes for tablet/manager |
| `cancellation_reason` | `TEXT` | `NULL` | Mandatory reason when status = `cancelled` |
| `confirmed_at` | `TIMESTAMPTZ` | `NULL` | Timestamp of store confirmation |
| `delivered_at` | `TIMESTAMPTZ` | `NULL` | Timestamp of courier delivery |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Checkout submission timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Last update timestamp |

- **Indexes**:
  - `idx_orders_status_created` on `(status, created_at DESC)`
  - `idx_orders_tracking_hash` on `(tracking_token_hash)`
  - `idx_orders_customer_id` on `(customer_id, created_at DESC)`
  - `idx_orders_number` on `(order_number)`

---

### 3.6. `order_items`
Immutable snapshots of line items.

| Column | PostgreSQL Type | Modifiers / Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Line item primary key |
| `order_id` | `UUID` | `NOT NULL REFERENCES orders(id) ON DELETE CASCADE` | Parent order |
| `product_id` | `UUID` | `NULL REFERENCES products(id) ON DELETE SET NULL` | Catalog link (preserves item if deleted) |
| `variant_id` | `UUID` | `NULL REFERENCES product_variants(id) ON DELETE SET NULL` | Variant link |
| `product_name_ar_snapshot` | `TEXT` | `NOT NULL` | Exact product Arabic title at order time |
| `product_name_en_snapshot` | `TEXT` | `NULL` | Product English title at order time |
| `variant_key_snapshot` | `TEXT` | `NOT NULL` | Variant key (`250g`, `500g`, `1000g`) |
| `variant_label_ar_snapshot`| `TEXT` | `NOT NULL` | Arabic label (`ربع كيلو (250g)`) |
| `unit_price_snapshot` | `NUMERIC(10, 2)`| `NOT NULL CHECK (unit_price_snapshot >= 0)` | Price at order creation time |
| `quantity` | `INTEGER` | `NOT NULL CHECK (quantity > 0 AND quantity <= 99)` | Order count |
| `line_total` | `NUMERIC(10, 2)`| `NOT NULL CHECK (line_total = unit_price_snapshot * quantity)` | Calculated line total |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Timestamp |

- **Indexes**:
  - `idx_order_items_order_id` on `(order_id)`

---

### 3.7. `order_status_history`
Full audit trail of all lifecycle changes.

| Column | PostgreSQL Type | Modifiers / Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Audit log primary key |
| `order_id` | `UUID` | `NOT NULL REFERENCES orders(id) ON DELETE CASCADE` | Associated order |
| `from_status` | `TEXT` | `NULL` | Preceding status |
| `to_status` | `TEXT` | `NOT NULL` | New status |
| `changed_by_user_id` | `UUID` | `NULL REFERENCES auth.users(id) ON DELETE SET NULL` | Auth ID of operator (identifies the shared `branch_tablet` account or manager) |
| `change_reason` | `TEXT` | `NULL` | Reason / customer call notes |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Transition timestamp |

- **Audit Attribution Note:** When transitions are performed from the store preparation tablet, `changed_by_user_id` reflects the shared authenticated `branch_tablet` account. Audit logs identify the workstation/shared role, not individual baristas.

- **Indexes**:
  - `idx_order_status_history_order` on `(order_id, created_at ASC)`

---

### 3.8. `admin_roles`
RBAC mapping linking Supabase `auth.users` to DR's Coffee management roles.

| Column | PostgreSQL Type | Modifiers / Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Role record ID |
| `user_id` | `UUID` | `NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE` | Supabase Auth user |
| `role` | `TEXT` | `NOT NULL CHECK (role IN ('super_admin', 'store_manager', 'branch_tablet'))` | Authorized role tier |
| `display_name` | `TEXT` | `NOT NULL` | Operator / Workstation label (e.g. `تابلت تحضير الفرع`) |
| `is_active` | `BOOLEAN` | `NOT NULL DEFAULT true` | Role active flag |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Creation timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Update timestamp |

- **Indexes**:
  - `idx_admin_roles_user_active` on `(user_id, is_active)`

---

### 3.9. `contact_messages`
Stores customer inquiries and wholesale partnership requests.

| Column | PostgreSQL Type | Modifiers / Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Message primary key |
| `sender_name` | `TEXT` | `NOT NULL` | Sender full name |
| `sender_phone` | `TEXT` | `NOT NULL` | Contact phone number |
| `message_type` | `TEXT` | `NOT NULL CHECK (message_type IN ('inquiry', 'wholesale', 'complaint'))` | Inquiry classification |
| `message_body` | `TEXT` | `NOT NULL` | Full inquiry text |
| `status` | `TEXT` | `NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'read', 'archived'))` | Operational state |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Submission timestamp |

- **Indexes**:
  - `idx_contact_messages_status` on `(status, created_at DESC)`

---

## 4. Order Lifecycle & Business Rule State Machine

### 4.1. Lifecycle State Machine Diagram

```mermaid
stateDiagram-v2
    [*] --> pending_review: Customer submits checkout (COD)
    
    pending_review --> confirmed: Store Manager calls customer & confirms delivery fee
    pending_review --> cancelled: Customer calls store to cancel / unserviceable address
    
    confirmed --> preparing: Branch Tablet starts grinding, roasting or packaging
    confirmed --> cancelled: Customer calls store to cancel prior to dispatch
    
    preparing --> out_for_delivery: Dispatcher hands parcel to courier
    preparing --> cancelled: Exceptional stock/machinery issue
    
    out_for_delivery --> delivered: Courier collects cash (COD) -> payment_status = 'collected'
    out_for_delivery --> cancelled: Customer refused delivery / no show
    
    delivered --> [*]
    cancelled --> [*]
```

### 4.2. Valid Transitions & Authorization Matrix

| Initial State | Target State | Authorized Actor | Pre-conditions & Required Payload |
|---|---|---|---|
| `[New]` | `pending_review` | Trusted Server (`create_order`) | Customer inputs validated; server computes `subtotal`; `delivery_fee = NULL`; `total = NULL`; `payment_method = 'cod'`; `payment_status = 'unpaid'`. |
| `pending_review` | `confirmed` | `store_manager`, `super_admin` | Store calls customer; confirms address; enters `delivery_fee >= 0`. `total` computed as `subtotal + delivery_fee`. |
| `pending_review` | `cancelled` | `store_manager`, `super_admin` | Customer calls store to cancel (`01038314642`) or address invalid. Store manager executes cancellation. `cancellation_reason` required. |
| `confirmed` | `preparing` | `branch_tablet`, `store_manager`, `super_admin` | Order acknowledged by branch fulfillment workstation. Audit log records `branch_tablet` account. |
| `confirmed` | `cancelled` | `store_manager`, `super_admin` | Customer calls store to cancel prior to parcel departure; `cancellation_reason` recorded. |
| `preparing` | `out_for_delivery` | `branch_tablet`, `store_manager` | Courier assigned; parcel packed. |
| `out_for_delivery` | `delivered` | `branch_tablet`, `store_manager`, `courier` (via admin API) | Courier collects cash (`total`). `payment_status` transitions from `'unpaid'` to `'collected'`. `delivered_at = now()`. |
| `out_for_delivery` | `cancelled` | `store_manager`, `super_admin` | Courier returns parcel; reason logged (`customer_unreachable`, `refused_delivery`). |

### 4.3. Business Rule Enforcement
1. **[CONFIRMED BUSINESS RULE] COD Exclusive**: `orders.payment_method` is strictly `'cod'`.
2. **[CONFIRMED BUSINESS RULE] Payment Status Distinction**:
   - `payment_status` is initialized to `'unpaid'`.
   - `payment_status` transitions to `'collected'` exclusively when courier hands over the parcel and collects the cash amount.
3. **[CONFIRMED BUSINESS RULE] Delivery Fee & Total Progression**:
   - At checkout submission: `delivery_fee = NULL` and `total = NULL`.
   - Prior to confirmation, the customer UI shows `subtotal`, with delivery fee noted as *"سيتم تأكيد رسوم التوصيل هاتفياً من المتجر"*.
   - When the store manager calls the customer and confirms the fee, `delivery_fee` is populated and `total` becomes `subtotal + delivery_fee`.
4. **[CONFIRMED BUSINESS RULE] Phone-Only Cancellation**:
   - There is NO online cancellation feature or timer on customer-facing pages.
   - Customers wishing to cancel an order must call the store directly on `01038314642`. Only authorized store managers can transition the order status to `cancelled`.
5. **[CONFIRMED BUSINESS RULE] Shared Tablet Audit Attribution**:
   - The preparation station tablet is authenticated under a shared account (`branch_tablet`).
   - Audit trail entries in `order_status_history` identify the shared tablet account ID, not individual staff members.

---

## 5. Secure Order Creation Architecture

### 5.1. Sequence Diagram: Trusted Server-Side Order Flow

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Browser / Customer
    participant API as Next.js API (/api/orders)
    participant RateLimiter as Provider-Agnostic Rate Limiter (DB / Distributed Cache)
    participant DB as Supabase PostgreSQL (RPC: create_order_v1)
    participant StoreStaff as Store Manager / Tablet

    Customer->>API: POST /api/orders (name, phone, address, items: [{productId, variantKey, quantity}])
    
    activate API
    API->>RateLimiter: Check IP + Phone limit (Provider-agnostic; max 5 orders/min)
    alt Rate limit exceeded
        RateLimiter-->>API: 429 Too Many Requests
        API-->>Customer: Error 429: تم تجاوز حد الطلبات، يرجى المحاولة بعد قليل
    end

    API->>API: Validate input schema with Zod (Egyptian phone regex, address length, item constraints)
    API->>API: Generate High-Entropy 32-Byte Tracking Token (raw_token)<br/>Compute tracking_token_hash = SHA256(raw_token)

    API->>DB: Execute RPC create_order_v1(payload, tracking_token_hash)
    activate DB
    
    DB->>DB: Begin Atomic Transaction
    DB->>DB: Query current prices & availability from product_variants
    
    alt Any variant unavailable or discontinued
        DB-->>API: ROLLBACK (Variant unavailable error)
        API-->>Customer: Error 409: أحد الأصناف غير متوفر حالياً
    end

    DB->>DB: Server calculates line totals & subtotal strictly from DB prices
    DB->>DB: Upsert customer record by phone (update latest name & default address)
    DB->>DB: Generate sequential order_number (e.g. DRS-202611-0012)
    DB->>DB: Insert into orders (status: 'pending_review', payment_status: 'unpaid', delivery_fee: NULL, total: NULL, subtotal, tracking_token_hash)
    DB->>DB: Bulk insert order_items with immutable snapshots
    DB->>DB: Insert initial record in order_status_history ('pending_review')
    DB->>DB: Commit Transaction
    
    DB-->>API: Return { order_number, subtotal, created_at, status }
    deactivate DB

    API-->>Customer: 201 Created { order_number, tracking_url: "/orders/track?token=...", subtotal, delivery_fee: null, total: null, status }
    deactivate API

    Note over StoreStaff,DB: Store Manager receives notification on branch tablet / dashboard
```

### 5.2. Atomic Order Transaction Design (PostgreSQL Stored Procedure)
- **Atomicity**: The entire order creation process occurs in a single PostgreSQL function (`create_order_v1`). If any constraint fails, the entire transaction rolls back.
- **Price Authority**: Client prices and subtotals are completely ignored. The database reads `product_variants.price` and computes `subtotal = SUM(price * quantity)`.
- **Initial Values**: `delivery_fee` is explicitly inserted as `NULL`, `total` as `NULL`, and `payment_status` as `'unpaid'`.

---

## 6. Supabase Security & Row-Level Security (RLS) Matrix

### 6.1. Role Definitions
1. **`anon` (Anonymous Web Visitors)**: Unauthenticated browser sessions browsing the shop or tracking their order with a valid token.
2. **`authenticated` (Future Logged-in Customers)**: Customers logged in through Supabase Auth (if customer accounts are enabled).
3. **`admin` (Store Personnel)**: Users in `auth.users` who have an active record in `admin_roles` (includes `store_manager`, `super_admin`, and the shared `branch_tablet` account).
4. **`service_role` (Trusted Next.js Backend)**: Secret server-side key used strictly inside Next.js server actions and API routes.

### 6.2. RLS Policy Matrix

| Table | `anon` Access | `authenticated` (Customer) | `admin` (`admin_roles`) | `service_role` |
|---|---|---|---|---|
| `categories` | `SELECT` (where `is_active = true`) | `SELECT` (where `is_active = true`) | `ALL` (Read/Write all) | `ALL` (Bypasses RLS) |
| `products` | `SELECT` (where `is_published = true`) | `SELECT` (where `is_published = true`) | `ALL` (Full Catalog Admin) | `ALL` (Bypasses RLS) |
| `product_variants` | `SELECT` (where `is_available = true`) | `SELECT` (where `is_available = true`) | `ALL` (Manage variants/prices) | `ALL` (Bypasses RLS) |
| `customers` | `NO ACCESS` (0 direct access) | `SELECT`, `UPDATE` (own record via `auth_user_id = auth.uid()`) | `SELECT`, `UPDATE` (Manager views customer list) | `ALL` (Server upserts during checkout) |
| `orders` | `NO ACCESS` (Direct query blocked) | `SELECT` (own orders if linked to user record) | `ALL` (Filter/Update statuses, delivery fees, payment collection) | `ALL` (Server handles creation & token lookup) |
| `order_items` | `NO ACCESS` (Direct query blocked) | `SELECT` (via parent order ownership) | `ALL` (Full item inspection) | `ALL` (Server writes snapshots) |
| `order_status_history` | `NO ACCESS` | `SELECT` (via parent order ownership) | `ALL` (View history / Append entries) | `ALL` (Server audit logger) |
| `admin_roles` | `NO ACCESS` | `SELECT` (only own record: `user_id = auth.uid()`) | `SELECT` (own role), `super_admin` has `ALL` | `ALL` |
| `contact_messages` | `NO ACCESS` (Inserts via server endpoint) | `NO ACCESS` | `ALL` (Read, process, archive) | `ALL` (Server inserts submissions) |

### 6.3. Order Tracking Security (High-Entropy Token Architecture)
1. At checkout, the server generates `raw_token = crypto.randomBytes(32).toString('hex')` (256 bits of entropy).
2. The database stores `tracking_token_hash = sha256(raw_token)`.
3. The customer receives a one-time link: `/orders/track?token=${raw_token}`.
4. The tracking endpoint (`GET /api/orders/track?token=...`) computes `sha256(token)` and looks up the order.
5. **Customer Privacy Protection**: The public tracking response returns sanitized order info only (status, item titles, subtotal, confirmed delivery fee if present, total if present, and masked phone `010****4642`). Full customer addresses and internal notes are never exposed.
6. **No Online Cancellation**: The tracking view displays a clear notice: *"لإلغاء أو تعديل الطلب، يرجى التواصل هاتفياً مع المتجر مباشرة على 01038314642"*.

---

## 7. Next.js Server Architecture & API Boundaries

### 7.1. Module & Directory Separation

```
drs-coffee-next/
├── app/
│   ├── api/
│   │   ├── orders/
│   │   │   ├── route.ts                 # POST: Create order (public, rate-limited)
│   │   │   └── track/
│   │   │       └── route.ts             # GET: Track order by token
│   │   ├── admin/
│   │   │   ├── orders/
│   │   │   │   ├── route.ts             # GET: Filter orders (admin only)
│   │   │   │   └── [id]/
│   │   │   │       ├── status/route.ts  # PATCH: Transition status (including collected payment)
│   │   │   │       └── delivery-fee/    # PATCH: Confirm delivery fee -> compute total
│   │   │   │           └── route.ts
│   │   │   └── catalog/
│   │   │       ├── products/route.ts    # POST/PUT: Admin catalog
│   │   │       └── variants/route.ts    # PATCH: Update price / stock
│   │   └── contact/
│   │       └── route.ts                 # POST: Contact / Wholesale inquiries
├── lib/
│   ├── supabase/
│   │   ├── client.ts                    # Public Browser Client (Anon key only)
│   │   ├── server.ts                    # Server Client (cookies, RLS auth context)
│   │   └── service.ts                   # Internal Service Role Client (Bypasses RLS)
│   ├── validation/
│   │   ├── order.schema.ts              # Zod schemas for order creation
│   │   └── admin.schema.ts              # Zod schemas for admin operations
│   └── security/
│       ├── rate-limiter.ts              # Provider-agnostic production rate limiter
│       ├── token.ts                     # Secure token generator & SHA-256 hasher
│       └── auth-guard.ts                # requireAdmin() server guard
```

### 7.2. Production Rate Limiting Specification (Provider-Agnostic)
- **Architecture Requirement**: The rate limiter must be **provider-agnostic**.
- **Supported Backends**:
  - PostgreSQL database-backed atomic token bucket / counter table (zero external dependency).
  - Managed Redis (Upstash or self-hosted Redis) as an optional external cache.
  - Edge Key-Value / Cloudflare Workers KV if deployed on edge runtimes.
- **Prohibition**: **In-memory production rate limiting is strictly forbidden**. Node.js process memory (`new Map()`) is ephemeral in serverless environments, does not share state across Next.js instances, and fails to protect against distributed abuse.
- **Policy**: Max 5 order submissions per IP and per Phone Number per minute.

---

## 8. Proposed API Contract

### 8.1. Create Order: `POST /api/orders`
- **Access**: Public (Rate-Limited).

#### Request Body:
```json
{
  "customerName": "د. هاني عثمان",
  "customerPhone": "01038314642",
  "deliveryAddress": "مدينة السادات — المنطقة السكنية الرابعة، عمارة 12",
  "deliveryNotes": "يرجى الاتصال قبل الوصول بنصف ساعة، طحن ناعم للكنكة",
  "items": [
    {
      "productId": "caffeine-blend",
      "variantKey": "250g",
      "quantity": 2
    },
    {
      "productId": "colombian",
      "variantKey": "1000g",
      "quantity": 1
    }
  ]
}
```

#### Success Response (`201 Created`):
```json
{
  "success": true,
  "order": {
    "orderNumber": "DRS-202611-0042",
    "status": "pending_review",
    "statusLabel": "قيد المراجعة وتأكيد رسوم التوصيل",
    "subtotal": 1410.0,
    "subtotalFormatted": "1410 ج.م",
    "deliveryFee": null,
    "deliveryFeeNote": "سيتم تأكيد رسوم التوصيل هاتفياً من المتجر",
    "total": null,
    "paymentMethod": "الدفع عند الاستلام (COD)",
    "paymentStatus": "unpaid",
    "trackingUrl": "/orders/track?token=7f9b2d8e4c1a5b6f3e2d1c0a9b8e7f6d5c4b3a2e1f0a9b8c7d6e5f4a3b2c1d0e",
    "createdAt": "2026-11-19T18:45:00.000Z"
  }
}
```

---

### 8.2. Track Order: `GET /api/orders/track?token=...`
- **Access**: Public with valid tracking token.

#### Response Before Delivery Fee Confirmation (`200 OK`):
```json
{
  "success": true,
  "order": {
    "orderNumber": "DRS-202611-0042",
    "status": "pending_review",
    "statusLabel": "قيد المراجعة",
    "customerName": "د. هاني ***",
    "customerPhone": "010****4642",
    "subtotal": 1410.0,
    "deliveryFee": null,
    "deliveryFeeNote": "سيتم تأكيد رسوم التوصيل هاتفياً من المتجر",
    "total": null,
    "paymentMethod": "الدفع عند الاستلام (COD)",
    "paymentStatus": "unpaid",
    "items": [
      {
        "name": "توليفة الكافيين",
        "variant": "ربع كيلو (250g)",
        "quantity": 2,
        "lineTotal": 320.0
      },
      {
        "name": "كولومبي",
        "variant": "كيلو كامل (1kg)",
        "quantity": 1,
        "lineTotal": 1090.0
      }
    ],
    "cancellationNotice": "لإلغاء أو تعديل الطلب، يرجى التواصل هاتفياً مع المتجر على 01038314642"
  }
}
```

#### Response After Delivery Fee Confirmation (`200 OK`):
```json
{
  "success": true,
  "order": {
    "orderNumber": "DRS-202611-0042",
    "status": "confirmed",
    "statusLabel": "تم تأكيد الطلب وجاري التحضير",
    "customerName": "د. هاني ***",
    "customerPhone": "010****4642",
    "subtotal": 1410.0,
    "deliveryFee": 25.0,
    "total": 1435.0,
    "paymentMethod": "الدفع عند الاستلام (COD)",
    "paymentStatus": "unpaid",
    "items": [
      {
        "name": "توليفة الكافيين",
        "variant": "ربع كيلو (250g)",
        "quantity": 2,
        "lineTotal": 320.0
      },
      {
        "name": "كولومبي",
        "variant": "كيلو كامل (1kg)",
        "quantity": 1,
        "lineTotal": 1090.0
      }
    ],
    "history": [
      { "status": "pending_review", "timestamp": "2026-11-19T18:45:00.000Z" },
      { "status": "confirmed", "timestamp": "2026-11-19T18:52:00.000Z" }
    ],
    "cancellationNotice": "لإلغاء أو تعديل الطلب، يرجى التواصل هاتفياً مع المتجر على 01038314642"
  }
}
```

---

### 8.3. Admin Update Delivery Fee: `PATCH /api/admin/orders/[id]/delivery-fee`
- **Access**: Admin Only (`store_manager`, `super_admin`).

#### Request Body:
```json
{
  "deliveryFee": 25.0,
  "adminNotes": "تم التواصل هاتفياً مع العميل والموافقة على موعد التسليم بعد صلاة العشاء"
}
```

#### Success Response (`200 OK`):
```json
{
  "success": true,
  "orderId": "e3b0c442-98fc-1c14-9afb-4c7a6e112233",
  "deliveryFee": 25.0,
  "total": 1435.0,
  "status": "confirmed",
  "paymentStatus": "unpaid",
  "updatedAt": "2026-11-19T18:52:00.000Z"
}
```

---

### 8.4. Admin Complete Delivery: `PATCH /api/admin/orders/[id]/status`
- **Access**: Admin / Branch Tablet / Courier.

#### Request Body:
```json
{
  "status": "delivered",
  "paymentStatus": "collected",
  "adminNotes": "تم تسليم الطلب وتحصيل المبلغ نقداً"
}
```

#### Success Response (`200 OK`):
```json
{
  "success": true,
  "orderId": "e3b0c442-98fc-1c14-9afb-4c7a6e112233",
  "status": "delivered",
  "paymentStatus": "collected",
  "deliveredAt": "2026-11-19T19:30:00.000Z"
}
```

---

## 9. Security Risks & Mitigation Strategies

| Security Threat | Severity | Technical Mitigation in Architecture |
|---|---|---|
| **Price Tampering** (Client submits modified subtotal or prices) | Critical | **Absolute server recalculation**: Client prices are discarded. Subtotal is computed inside the database transaction from `product_variants.price`. |
| **Order Enumeration** (Attacker scrapes all orders via `/orders/1, 2, 3`) | High | **Cryptographic token hashing**: Orders are tracked via 256-bit random tokens. URLs use tokens; DB stores only SHA-256 hashes. Masked PII returned. |
| **Spam / Bot Order Flooding** (Fake orders overwhelming Sadat branch) | High | **Provider-agnostic rate limiting**: Enforce max 5 orders/min per IP and Phone. In-memory rate limiting is forbidden. |
| **Unauthorized Admin Actions** (Non-staff modifying order statuses) | Critical | **Multi-tier RLS + Server Guard**: Frontend controls are never trusted. Every admin endpoint checks `admin_roles` via server-side `requireAdmin()`. |
| **Database Injection / Corruption** | Medium | **Zod schema validation + Parameterized Supabase queries**. Check constraints at PostgreSQL level for non-negative prices and valid Egyptian phone numbers. |

---

## 10. Status of Architectural Decisions

All key operational and business decisions have been officially resolved:
- **10 Coffee Bean Products**: Confirmed. Drinks are omitted from launch and deferred until verified business data is provided.
- **Phone Verification**: Confirmed manual store telephone confirmation. OTP is excluded.
- **Customer Cancellation**: Confirmed phone-only (`01038314642`). Online cancellation is excluded.
- **Branch Tablet Authentication**: Confirmed single shared authenticated account (`branch_tablet`) with audit logs attributed to the shared workstation account.
- **Fee Progression**: Confirmed `delivery_fee` and `total` remain `NULL` until manual store confirmation.
- **Payment Method & Status**: Confirmed COD only; `payment_status` progresses from `'unpaid'` to `'collected'`.
- **Rate Limiting**: Confirmed provider-agnostic production rate limiting; in-memory is prohibited.

Zero open business blockers remain for Phase 9.2 implementation planning.
