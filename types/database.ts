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
          default_address: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          auth_user_id?: string | null;
          phone: string;
          full_name: string;
          default_address: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          auth_user_id?: string | null;
          phone?: string;
          full_name?: string;
          default_address?: string;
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
          changed_by: string | null;
          change_reason: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          from_status?: OrderStatus | null;
          to_status: OrderStatus;
          changed_by?: string | null;
          change_reason?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          from_status?: OrderStatus | null;
          to_status?: OrderStatus;
          changed_by?: string | null;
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
