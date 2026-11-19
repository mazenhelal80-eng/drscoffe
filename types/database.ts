// ==============================================================================
// DR's Coffee — TypeScript Database Definitions
// File: types/database.ts
// Matches PostgreSQL Schema from supabase/migrations/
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
  | 'confirmed'
  | 'preparing'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export type PaymentMethod = 'cod';
export type PaymentStatus = 'unpaid' | 'collected';
export type AdminRoleType = 'super_admin' | 'store_manager' | 'branch_tablet';
export type ContactMessageType = 'inquiry' | 'wholesale' | 'complaint';
export type ContactMessageStatus = 'new' | 'read' | 'archived';
export type CategoryType = 'beans' | 'hot_drinks' | 'cold_drinks';

export type Database = {
  public: {
    Tables: {
      categories: {
        Row: {
          id: string;
          slug: string;
          name_ar: string;
          name_en: string;
          type: CategoryType;
          display_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name_ar: string;
          name_en: string;
          type: CategoryType;
          display_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          name_ar?: string;
          name_en?: string;
          type?: CategoryType;
          display_order?: number;
          is_active?: boolean;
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
          roast_level: string | null;
          intensity: number | null;
          is_featured: boolean;
          is_published: boolean;
          display_order: number;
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
          roast_level?: string | null;
          intensity?: number | null;
          is_featured?: boolean;
          is_published?: boolean;
          display_order?: number;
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
          roast_level?: string | null;
          intensity?: number | null;
          is_featured?: boolean;
          is_published?: boolean;
          display_order?: number;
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
          price: number;
          is_available: boolean;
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
          price: number;
          is_available?: boolean;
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
          price?: number;
          is_available?: boolean;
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
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          role: AdminRoleType;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          role?: AdminRoleType;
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
}
