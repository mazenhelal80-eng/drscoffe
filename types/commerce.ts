// ==============================================================================
// DR's Coffee — Shared Commerce Domain Types
// File: types/commerce.ts
// Single source of truth for catalog, pricing, discounts, drinks, and cart.
// ==============================================================================

import type { GrindKey } from "@/lib/data/products";

export type CommerceCategoryType =
  | "beans"
  | "coffee"
  | "drinks"
  | "hot_drinks"
  | "cold_drinks"
  | "accessories"
  | "addons"
  | "general";

export type CommerceProductType =
  | "beans"
  | "coffee"
  | "drinks"
  | "hot_drinks"
  | "cold_drinks"
  | "addons"
  | "accessories"
  | "other";

export type VariantType = "weight" | "size" | "unit";
export type DiscountType = "percentage" | "fixed";
export type TemperatureOption = "hot" | "iced";

export interface CatalogCategory {
  id: string;
  slug: string;
  name_ar: string;
  name_en: string;
  description_ar: string | null;
  description_en: string | null;
  image_url: string | null;
  type: CommerceCategoryType;
  display_order: number;
  is_active: boolean;
  is_visible: boolean;
}

export interface CatalogDiscount {
  id: string;
  name: string;
  display_label: string;
  discount_type: DiscountType;
  discount_value: number;
  product_id: string | null;
  variant_id: string | null;
  category_id: string | null;
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
  priority: number;
  requires_coupon?: boolean;
  coupon_kind?: string | null;
}

export type CouponStatus = "issued" | "reserved" | "redeemed" | "expired" | "revoked";
export type CouponKind = "welcome" | "campaign";

export interface PublicCouponInfo {
  id: string;
  code: string;
  kind: CouponKind;
  discountType: DiscountType;
  discountValue: number;
  status: CouponStatus;
  issuedAt: string;
  expiresAt: string;
  redeemedAt: string | null;
}

export interface ResolvedVariantPricing {
  originalPrice: number;
  finalPrice: number;
  discountAmount: number;
  discountLabel: string | null;
  discountId: string | null;
  hasDiscount: boolean;
}

export interface CatalogVariant {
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
  pricing: ResolvedVariantPricing;
}

export interface CatalogAddon {
  id: string;
  product_id: string | null;
  name_ar: string;
  name_en: string;
  price: number;
  is_available: boolean;
  display_order: number;
}

export interface CatalogProduct {
  id: string;
  slug: string;
  category_id: string;
  category_slug: string;
  category_name_ar: string;
  category_name_en: string;
  name_ar: string;
  name_en: string;
  description_ar: string;
  description_en: string | null;
  image_url: string;
  additional_images: string[];
  sku: string | null;
  product_type: CommerceProductType;
  roast_level: string | null;
  origin: string | null;
  flavor_notes: string[];
  preparation_recommendations: string[];
  temperature_options: TemperatureOption[];
  badge_label: string | null;
  is_featured: boolean;
  is_best_seller: boolean;
  is_published: boolean;
  is_active: boolean;
  display_priority: number;
  variants: CatalogVariant[];
  addons: CatalogAddon[];
  /** Highest-priority active discount badge if any variant is discounted */
  active_discount_label: string | null;
}

export interface SelectedCartAddon {
  id: string;
  name_ar: string;
  name_en: string;
  price: number;
}

export interface UnifiedCartItem {
  key: string;
  productId: string;
  productSlug: string;
  productNameAr: string;
  productNameEn: string;
  productImage: string;
  productType: CommerceProductType;
  variantId: string;
  variantKey: string;
  variantLabelAr: string;
  variantLabelEn: string;
  weightGrams: number | null;
  grind?: GrindKey;
  temperature?: TemperatureOption;
  addons: SelectedCartAddon[];
  quantity: number;
  originalUnitPrice: number;
  discountAmountPerUnit: number;
  discountLabel: string | null;
  addonsUnitTotal: number;
  unitPrice: number; // discounted base + addons
  lineOriginalTotal: number;
  lineDiscountTotal: number;
  lineTotal: number;
  totalWeightGrams: number;
}

export function isDrinkProductType(type: string): boolean {
  return type === "drinks" || type === "hot_drinks" || type === "cold_drinks";
}

export function isCoffeeProductType(type: string): boolean {
  return type === "beans" || type === "coffee";
}
