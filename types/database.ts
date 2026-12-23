// ==============================================================================
// DR's Coffee — TypeScript Database Definitions (Synchronized with Live Schema)
// File: types/database.ts
// Matches PostgreSQL Schema from supabase/migrations/ (20261119 -> 20261209)
// ==============================================================================

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type OrderStatus =
  | 'pending_review'
  | 'awaiting_whatsapp_confirmation'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'out_for_delivery'
  | 'delivered'
  | 'completed'
  | 'cancelled';

export type PaymentMethod = 'cod';
export type PaymentStatus = 'unpaid' | 'collected';
export type AdminRoleType = 'super_admin' | 'store_manager' | 'branch_tablet';
export type ContactMessageType = 'inquiry' | 'wholesale' | 'complaint';
export type ContactMessageStatus = 'new' | 'read' | 'archived';
export type CategoryType =
  | 'beans'
  | 'hot_drinks'
  | 'cold_drinks'
  | 'drinks'
  | 'accessories'
  | 'addons'
  | 'general';
export type DiscountType = 'percentage' | 'fixed';
export type VariantType = 'weight' | 'size' | 'unit';

export type Database = {
  public: {
    Tables: {
      categories: {
        Row: {
          id: string;
          slug: string;
          name_ar: string;
          name_en: string;
          description_ar: string | null;
          description_en: string | null;
          image_url: string | null;
          type: CategoryType;
          display_order: number;
          is_active: boolean;
          is_visible: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name_ar: string;
          name_en: string;
          description_ar?: string | null;
          description_en?: string | null;
          image_url?: string | null;
          type: CategoryType;
          display_order?: number;
          is_active?: boolean;
          is_visible?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          name_ar?: string;
          name_en?: string;
          description_ar?: string | null;
          description_en?: string | null;
          image_url?: string | null;
          type?: CategoryType;
          display_order?: number;
          is_active?: boolean;
          is_visible?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      products: {
        Row: {
          id: string;
          category_id: string;
          slug: string;
          name_ar: string;
          name_en: string;
          description_ar: string;
          description_en: string | null;
          image_url: string;
          additional_images: string[];
          sku: string | null;
          product_type: string;
          roast_level: string | null;
          origin: string | null;
          flavor_notes: string[];
          preparation_recommendations: string[];
          temperature_options: string[];
          badge_label: string | null;
          is_featured: boolean;
          is_best_seller: boolean;
          is_published: boolean;
          is_active: boolean;
          display_priority: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          category_id: string;
          slug: string;
          name_ar: string;
          name_en: string;
          description_ar: string;
          description_en?: string | null;
          image_url: string;
          additional_images?: string[];
          sku?: string | null;
          product_type?: string;
          roast_level?: string | null;
          origin?: string | null;
          flavor_notes?: string[];
          preparation_recommendations?: string[];
          temperature_options?: string[];
          badge_label?: string | null;
          is_featured?: boolean;
          is_best_seller?: boolean;
          is_published?: boolean;
          is_active?: boolean;
          display_priority?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          category_id?: string;
          slug?: string;
          name_ar?: string;
          name_en?: string;
          description_ar?: string;
          description_en?: string | null;
          image_url?: string;
          additional_images?: string[];
          sku?: string | null;
          product_type?: string;
          roast_level?: string | null;
          origin?: string | null;
          flavor_notes?: string[];
          preparation_recommendations?: string[];
          temperature_options?: string[];
          badge_label?: string | null;
          is_featured?: boolean;
          is_best_seller?: boolean;
          is_published?: boolean;
          is_active?: boolean;
          display_priority?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      product_variants: {
        Row: {
          id: string;
          product_id: string;
          variant_key: string;
          label_ar: string;
          label_en: string;
          weight_grams: number | null;
          size_ml: number | null;
          price: number;
          sku: string | null;
          stock_quantity: number | null;
          track_inventory: boolean;
          variant_type: VariantType;
          is_available: boolean;
          display_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          variant_key: string;
          label_ar: string;
          label_en: string;
          weight_grams?: number | null;
          size_ml?: number | null;
          price: number;
          sku?: string | null;
          stock_quantity?: number | null;
          track_inventory?: boolean;
          variant_type?: VariantType;
          is_available?: boolean;
          display_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          variant_key?: string;
          label_ar?: string;
          label_en?: string;
          weight_grams?: number | null;
          size_ml?: number | null;
          price?: number;
          sku?: string | null;
          stock_quantity?: number | null;
          track_inventory?: boolean;
          variant_type?: VariantType;
          is_available?: boolean;
          display_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      discounts: {
        Row: {
          id: string;
          name: string;
          display_label: string | null;
          discount_type: DiscountType;
          discount_value: number;
          product_id: string | null;
          variant_id: string | null;
          category_id: string | null;
          starts_at: string | null;
          ends_at: string | null;
          is_active: boolean;
          priority: number;
          requires_coupon: boolean;
          coupon_kind: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          display_label?: string | null;
          discount_type: DiscountType;
          discount_value: number;
          product_id?: string | null;
          variant_id?: string | null;
          category_id?: string | null;
          starts_at?: string | null;
          ends_at?: string | null;
          is_active?: boolean;
          priority?: number;
          requires_coupon?: boolean;
          coupon_kind?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          display_label?: string | null;
          discount_type?: DiscountType;
          discount_value?: number;
          product_id?: string | null;
          variant_id?: string | null;
          category_id?: string | null;
          starts_at?: string | null;
          ends_at?: string | null;
          is_active?: boolean;
          priority?: number;
          requires_coupon?: boolean;
          coupon_kind?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      product_addons: {
        Row: {
          id: string;
          product_id: string | null;
          category_id: string | null;
          name_ar: string;
          name_en: string | null;
          price: number;
          is_available: boolean;
          display_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          product_id?: string | null;
          category_id?: string | null;
          name_ar: string;
          name_en?: string | null;
          price: number;
          is_available?: boolean;
          display_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string | null;
          category_id?: string | null;
          name_ar?: string;
          name_en?: string | null;
          price?: number;
          is_available?: boolean;
          display_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      customers: {
        Row: {
          id: string;
          auth_user_id: string | null;
          phone: string;
          full_name: string;
          default_address: string | null;
          registered_at: string | null;
          registration_source: string | null;
          marketing_consent: boolean;
          marketing_consent_at: string | null;
          consent_version: string | null;
          phone_verified_at: string | null;
          identity_token_version: number;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          auth_user_id?: string | null;
          phone: string;
          full_name: string;
          default_address?: string | null;
          registered_at?: string | null;
          registration_source?: string | null;
          marketing_consent?: boolean;
          marketing_consent_at?: string | null;
          consent_version?: string | null;
          phone_verified_at?: string | null;
          identity_token_version?: number;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          auth_user_id?: string | null;
          phone?: string;
          full_name?: string;
          default_address?: string | null;
          registered_at?: string | null;
          registration_source?: string | null;
          marketing_consent?: boolean;
          marketing_consent_at?: string | null;
          consent_version?: string | null;
          phone_verified_at?: string | null;
          identity_token_version?: number;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      orders: {
        Row: {
          id: string;
          order_number: string;
          tracking_token_hash: string;
          customer_id: string;
          customer_name_snapshot: string;
          customer_phone_snapshot: string;
          delivery_address: string;
          delivery_notes: string | null;
          status: OrderStatus;
          payment_method: PaymentMethod;
          payment_status: PaymentStatus;
          subtotal: number;
          discount_total: number;
          coupon_id: string | null;
          coupon_code_snapshot: string | null;
          coupon_discount_total: number;
          automatic_discount_total: number;
          attributed_campaign_id: string | null;
          attributed_notification_id: string | null;
          attributed_delivery_id: string | null;
          attributed_at: string | null;
          delivery_fee: number | null;
          delivery_fee_confirmed: boolean;
          total: number | null;
          admin_notes: string | null;
          cancellation_reason: string | null;
          confirmed_at: string | null;
          delivered_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          order_number: string;
          tracking_token_hash: string;
          customer_id: string;
          customer_name_snapshot: string;
          customer_phone_snapshot: string;
          delivery_address: string;
          delivery_notes?: string | null;
          status?: OrderStatus;
          payment_method?: PaymentMethod;
          payment_status?: PaymentStatus;
          subtotal: number;
          discount_total?: number;
          coupon_id?: string | null;
          coupon_code_snapshot?: string | null;
          coupon_discount_total?: number;
          automatic_discount_total?: number;
          attributed_campaign_id?: string | null;
          attributed_notification_id?: string | null;
          attributed_delivery_id?: string | null;
          attributed_at?: string | null;
          delivery_fee?: number | null;
          delivery_fee_confirmed?: boolean;
          total?: number | null;
          admin_notes?: string | null;
          cancellation_reason?: string | null;
          confirmed_at?: string | null;
          delivered_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          order_number?: string;
          tracking_token_hash?: string;
          customer_id?: string;
          customer_name_snapshot?: string;
          customer_phone_snapshot?: string;
          delivery_address?: string;
          delivery_notes?: string | null;
          status?: OrderStatus;
          payment_method?: PaymentMethod;
          payment_status?: PaymentStatus;
          subtotal?: number;
          discount_total?: number;
          coupon_id?: string | null;
          coupon_code_snapshot?: string | null;
          coupon_discount_total?: number;
          automatic_discount_total?: number;
          attributed_campaign_id?: string | null;
          attributed_notification_id?: string | null;
          attributed_delivery_id?: string | null;
          attributed_at?: string | null;
          delivery_fee?: number | null;
          delivery_fee_confirmed?: boolean;
          total?: number | null;
          admin_notes?: string | null;
          cancellation_reason?: string | null;
          confirmed_at?: string | null;
          delivered_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          product_id: string | null;
          variant_id: string | null;
          product_name_ar_snapshot: string;
          product_name_en_snapshot: string;
          variant_key_snapshot: string;
          variant_label_ar_snapshot: string;
          grind_preference: string | null;
          temperature_snapshot: string | null;
          addons_snapshot: Json;
          addons_total: number;
          original_unit_price_snapshot: number | null;
          discount_amount_snapshot: number;
          discount_label_snapshot: string | null;
          unit_price_snapshot: number;
          quantity: number;
          line_total: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          product_id?: string | null;
          variant_id?: string | null;
          product_name_ar_snapshot: string;
          product_name_en_snapshot: string;
          variant_key_snapshot: string;
          variant_label_ar_snapshot: string;
          grind_preference?: string | null;
          temperature_snapshot?: string | null;
          addons_snapshot?: Json;
          addons_total?: number;
          original_unit_price_snapshot?: number | null;
          discount_amount_snapshot?: number;
          discount_label_snapshot?: string | null;
          unit_price_snapshot: number;
          quantity: number;
          line_total: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          product_id?: string | null;
          variant_id?: string | null;
          product_name_ar_snapshot?: string;
          product_name_en_snapshot?: string;
          variant_key_snapshot?: string;
          variant_label_ar_snapshot?: string;
          grind_preference?: string | null;
          temperature_snapshot?: string | null;
          addons_snapshot?: Json;
          addons_total?: number;
          original_unit_price_snapshot?: number | null;
          discount_amount_snapshot?: number;
          discount_label_snapshot?: string | null;
          unit_price_snapshot?: number;
          quantity?: number;
          line_total?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      order_status_history: {
        Row: {
          id: string;
          order_id: string;
          from_status: OrderStatus | null;
          to_status: OrderStatus;
          changed_by_user_id: string | null;
          change_reason: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          from_status?: OrderStatus | null;
          to_status: OrderStatus;
          changed_by_user_id?: string | null;
          change_reason?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          from_status?: OrderStatus | null;
          to_status?: OrderStatus;
          changed_by_user_id?: string | null;
          change_reason?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      admin_roles: {
        Row: {
          id: string;
          user_id: string;
          role: AdminRoleType;
          display_name: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          role: AdminRoleType;
          display_name?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          role?: AdminRoleType;
          display_name?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      coupons: {
        Row: {
          id: string;
          code: string;
          customer_id: string;
          discount_id: string | null;
          kind: "welcome" | "campaign";
          discount_type: "percentage" | "fixed";
          discount_value: number;
          status: "issued" | "reserved" | "redeemed" | "expired" | "revoked";
          issued_at: string;
          expires_at: string;
          reserved_order_id: string | null;
          redeemed_order_id: string | null;
          redeemed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          customer_id: string;
          discount_id?: string | null;
          kind?: "welcome" | "campaign";
          discount_type: "percentage" | "fixed";
          discount_value: number;
          status?: "issued" | "reserved" | "redeemed" | "expired" | "revoked";
          issued_at?: string;
          expires_at: string;
          reserved_order_id?: string | null;
          redeemed_order_id?: string | null;
          redeemed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: "issued" | "reserved" | "redeemed" | "expired" | "revoked";
          reserved_order_id?: string | null;
          redeemed_order_id?: string | null;
          redeemed_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      growth_events: {
        Row: {
          id: string;
          event_type:
            | "page_view"
            | "visit_start"
            | "welcome_shown"
            | "welcome_dismissed"
            | "registration_completed"
            | "coupon_copied"
            | "coupon_applied"
            | "coupon_redeemed";
          visitor_id: string;
          session_id: string;
          is_returning_visitor: boolean;
          customer_id: string | null;
          coupon_id: string | null;
          path: string | null;
          referrer_origin: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          event_type:
            | "page_view"
            | "visit_start"
            | "welcome_shown"
            | "welcome_dismissed"
            | "registration_completed"
            | "coupon_copied"
            | "coupon_applied"
            | "coupon_redeemed";
          visitor_id: string;
          session_id: string;
          is_returning_visitor?: boolean;
          customer_id?: string | null;
          coupon_id?: string | null;
          path?: string | null;
          referrer_origin?: string | null;
          created_at?: string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      rate_limit_buckets: {
        Row: {
          bucket_key: string;
          request_count: number;
          reset_at: string;
          updated_at: string;
        };
        Insert: {
          bucket_key: string;
          request_count?: number;
          reset_at: string;
          updated_at?: string;
        };
        Update: {
          request_count?: number;
          reset_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      push_subscriptions: {
        Row: {
          id: string;
          customer_id: string;
          endpoint: string;
          p256dh: string;
          auth: string;
          platform: "android" | "ios" | "desktop" | "unknown" | null;
          browser: string | null;
          device_label: string | null;
          status: "active" | "revoked" | "expired" | "failed";
          failure_count: number;
          last_success_at: string | null;
          last_failure_at: string | null;
          last_failure_reason: string | null;
          revoked_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          customer_id: string;
          endpoint: string;
          p256dh: string;
          auth: string;
          platform?: "android" | "ios" | "desktop" | "unknown" | null;
          browser?: string | null;
          device_label?: string | null;
          status?: "active" | "revoked" | "expired" | "failed";
          failure_count?: number;
          last_success_at?: string | null;
          last_failure_at?: string | null;
          last_failure_reason?: string | null;
          revoked_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: "active" | "revoked" | "expired" | "failed";
          failure_count?: number;
          last_success_at?: string | null;
          last_failure_at?: string | null;
          last_failure_reason?: string | null;
          revoked_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          campaign_id: string | null;
          notification_type: "test" | "welcome" | "offer" | "order_update" | "campaign";
          title: string;
          body: string;
          target_url: string;
          icon_url: string | null;
          badge_url: string | null;
          image_url: string | null;
          created_by_user_id: string | null;
          target_customer_id: string | null;
          idempotency_key: string | null;
          status: "queued" | "processing" | "completed" | "failed";
          total_targets: number;
          accepted_count: number;
          failed_count: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          campaign_id?: string | null;
          notification_type?: "test" | "welcome" | "offer" | "order_update" | "campaign";
          title: string;
          body: string;
          target_url?: string;
          icon_url?: string | null;
          badge_url?: string | null;
          image_url?: string | null;
          created_by_user_id?: string | null;
          target_customer_id?: string | null;
          idempotency_key?: string | null;
          status?: "queued" | "processing" | "completed" | "failed";
          total_targets?: number;
          accepted_count?: number;
          failed_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          campaign_id?: string | null;
          status?: "queued" | "processing" | "completed" | "failed";
          total_targets?: number;
          accepted_count?: number;
          failed_count?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      campaigns: {
        Row: {
          id: string;
          name: string;
          goal:
            | "new_offer"
            | "returning_customers"
            | "offer_reminder"
            | "new_product"
            | "increase_visits"
            | "reactivate_inactive"
            | "seasonal"
            | "custom";
          status:
            | "draft"
            | "scheduled"
            | "queued"
            | "sending"
            | "completed"
            | "partially_failed"
            | "failed"
            | "cancelled";
          segment_rules: Json;
          segment_logic: "AND" | "OR";
          title: string;
          body: string;
          target_url: string;
          image_url: string | null;
          cta_label: string | null;
          scheduled_at: string | null;
          started_at: string | null;
          completed_at: string | null;
          cancelled_at: string | null;
          created_by_user_id: string | null;
          notification_id: string | null;
          idempotency_key: string | null;
          worker_lock_id: string | null;
          worker_locked_at: string | null;
          targeted_customers_count: number;
          eligible_subscriptions_count: number;
          accepted_count: number;
          failed_count: number;
          clicked_count: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          goal?:
            | "new_offer"
            | "returning_customers"
            | "offer_reminder"
            | "new_product"
            | "increase_visits"
            | "reactivate_inactive"
            | "seasonal"
            | "custom";
          status?:
            | "draft"
            | "scheduled"
            | "queued"
            | "sending"
            | "completed"
            | "partially_failed"
            | "failed"
            | "cancelled";
          segment_rules?: Json;
          segment_logic?: "AND" | "OR";
          title: string;
          body: string;
          target_url?: string;
          image_url?: string | null;
          cta_label?: string | null;
          scheduled_at?: string | null;
          started_at?: string | null;
          completed_at?: string | null;
          cancelled_at?: string | null;
          created_by_user_id?: string | null;
          notification_id?: string | null;
          idempotency_key?: string | null;
          worker_lock_id?: string | null;
          worker_locked_at?: string | null;
          targeted_customers_count?: number;
          eligible_subscriptions_count?: number;
          accepted_count?: number;
          failed_count?: number;
          clicked_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          goal?:
            | "new_offer"
            | "returning_customers"
            | "offer_reminder"
            | "new_product"
            | "increase_visits"
            | "reactivate_inactive"
            | "seasonal"
            | "custom";
          status?:
            | "draft"
            | "scheduled"
            | "queued"
            | "sending"
            | "completed"
            | "partially_failed"
            | "failed"
            | "cancelled";
          segment_rules?: Json;
          segment_logic?: "AND" | "OR";
          title?: string;
          body?: string;
          target_url?: string;
          image_url?: string | null;
          cta_label?: string | null;
          scheduled_at?: string | null;
          started_at?: string | null;
          completed_at?: string | null;
          cancelled_at?: string | null;
          notification_id?: string | null;
          idempotency_key?: string | null;
          worker_lock_id?: string | null;
          worker_locked_at?: string | null;
          targeted_customers_count?: number;
          eligible_subscriptions_count?: number;
          accepted_count?: number;
          failed_count?: number;
          clicked_count?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      notification_deliveries: {
        Row: {
          id: string;
          notification_id: string;
          subscription_id: string;
          customer_id: string;
          status: "queued" | "attempted" | "accepted" | "failed" | "clicked" | "closed";
          http_status: number | null;
          error_code: string | null;
          error_message: string | null;
          attempted_at: string | null;
          accepted_at: string | null;
          clicked_at: string | null;
          closed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          notification_id: string;
          subscription_id: string;
          customer_id: string;
          status?: "queued" | "attempted" | "accepted" | "failed" | "clicked" | "closed";
          http_status?: number | null;
          error_code?: string | null;
          error_message?: string | null;
          attempted_at?: string | null;
          accepted_at?: string | null;
          clicked_at?: string | null;
          closed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: "queued" | "attempted" | "accepted" | "failed" | "clicked" | "closed";
          http_status?: number | null;
          error_code?: string | null;
          error_message?: string | null;
          attempted_at?: string | null;
          accepted_at?: string | null;
          clicked_at?: string | null;
          closed_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      contact_messages: {
        Row: {
          id: string;
          sender_name: string;
          sender_phone: string;
          message_type: ContactMessageType;
          message_body: string;
          status: ContactMessageStatus;
          created_at: string;
        };
        Insert: {
          id?: string;
          sender_name: string;
          sender_phone: string;
          message_type: ContactMessageType;
          message_body: string;
          status?: ContactMessageStatus;
          created_at?: string;
        };
        Update: {
          id?: string;
          sender_name?: string;
          sender_phone?: string;
          message_type?: ContactMessageType;
          message_body?: string;
          status?: ContactMessageStatus;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      generate_order_number: {
        Args: Record<string, never>;
        Returns: string;
      };
      create_order_v1: {
        Args: {
          p_payload: Json;
          p_tracking_token_hash: string;
        };
        Returns: Json;
      };
      register_customer_v1: {
        Args: {
          p_full_name: string;
          p_phone: string;
          p_address: string;
          p_source: string;
          p_marketing_consent: boolean;
          p_consent_version: string;
          p_coupon_code: string;
        };
        Returns: Json;
      };
      redeem_order_coupon_v1: {
        Args: { p_order_id: string };
        Returns: boolean;
      };
      release_order_coupon_v1: {
        Args: { p_order_id: string };
        Returns: boolean;
      };
      consume_rate_limit: {
        Args: {
          p_key: string;
          p_limit: number;
          p_window_seconds: number;
        };
        Returns: Json;
      };
      get_growth_analytics_v1: {
        Args: {
          p_start?: string | null;
        };
        Returns: Json;
      };
      upsert_push_subscription_v1: {
        Args: {
          p_customer_id: string;
          p_endpoint: string;
          p_p256dh: string;
          p_auth: string;
          p_platform?: string;
          p_browser?: string | null;
          p_device_label?: string | null;
        };
        Returns: Json;
      };
      get_push_admin_stats_v1: {
        Args: Record<string, never>;
        Returns: Json;
      };
      claim_due_campaigns_v1: {
        Args: {
          p_worker_id: string;
          p_limit?: number;
          p_lock_timeout_minutes?: number;
        };
        Returns: Json;
      };
      get_growth_intelligence_v2: {
        Args: {
          p_start: string;
          p_end: string;
          p_prev_start: string;
          p_prev_end: string;
        };
        Returns: Json;
      };
    };
    Enums: {
      order_status: OrderStatus;
      payment_method: PaymentMethod;
      payment_status: PaymentStatus;
      admin_role_type: AdminRoleType;
      contact_message_type: ContactMessageType;
      contact_message_status: ContactMessageStatus;
      category_type: CategoryType;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
