// ==============================================================================
// DR's Coffee — Server-Side Dynamic Catalog Loader
// File: lib/data/catalog.server.ts
// Single source of truth reading categories, products, variants, discounts,
// and add-ons directly from Supabase and applying centralized pricing.
// ==============================================================================

import "server-only";
import { connection } from "next/server";
import { getAdminClient } from "@/lib/supabase/admin";
import {
  calculateVariantPricing,
  resolveBestDiscount,
} from "@/lib/services/pricing";
import { MIN_PACKAGE_GRAMS } from "@/lib/data/products";
import {
  type CatalogAddon,
  type CatalogCategory,
  type CatalogDiscount,
  type CatalogProduct,
  type CatalogVariant,
  type CommerceCategoryType,
  type CommerceProductType,
  type TemperatureOption,
  type VariantType,
  isCoffeeProductType,
  isDrinkProductType,
} from "@/types/commerce";

interface RawCategoryRow {
  id: string;
  slug: string;
  name_ar: string;
  name_en: string;
  description_ar?: string | null;
  description_en?: string | null;
  image_url?: string | null;
  type: string;
  display_order: number;
  is_active: boolean;
  is_visible?: boolean;
}

interface RawVariantRow {
  id: string;
  product_id: string;
  variant_key: string;
  label_ar: string;
  label_en: string;
  weight_grams: number | null;
  size_ml?: number | null;
  price: number;
  sku?: string | null;
  stock_quantity?: number | null;
  track_inventory?: boolean;
  variant_type?: string;
  is_available: boolean;
  display_order?: number;
}

interface RawProductRow {
  id: string;
  slug: string;
  category_id: string;
  name_ar: string;
  name_en: string;
  description_ar: string;
  description_en: string | null;
  image_url: string;
  additional_images?: string[] | null;
  sku?: string | null;
  product_type: string;
  roast_level: string | null;
  origin?: string | null;
  flavor_notes?: string[] | null;
  preparation_recommendations?: string[] | null;
  temperature_options?: string[] | null;
  badge_label?: string | null;
  is_featured: boolean;
  is_best_seller?: boolean;
  is_published: boolean;
  is_active?: boolean;
  display_priority?: number;
  product_variants?: RawVariantRow[];
}

export interface PublicCatalogData {
  categories: CatalogCategory[];
  products: CatalogProduct[];
  discounts: CatalogDiscount[];
  globalAddons: CatalogAddon[];
  databaseConnected: boolean;
}

export async function getPublicCatalog(): Promise<PublicCatalogData> {
  await connection();
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return {
      categories: [],
      products: [],
      discounts: [],
      globalAddons: [],
      databaseConnected: false,
    };
  }

  try {
    const supabase = getAdminClient();
    const now = new Date();

    const [catsRes, prodsRes, discsRes, addonsRes] = await Promise.all([
      supabase
        .from("categories")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true }),
      supabase
        .from("products")
        .select("*, product_variants(*)")
        .eq("is_published", true)
        .order("display_priority", { ascending: false })
        .order("created_at", { ascending: true }),
      supabase
        .from("discounts" as never)
        .select("*")
        .eq("is_active", true)
        .order("priority", { ascending: false }),
      supabase
        .from("product_addons" as never)
        .select("*")
        .eq("is_available", true)
        .order("display_order", { ascending: true }),
    ]);

    if (catsRes.error || prodsRes.error) {
      console.error("Catalog query error:", catsRes.error || prodsRes.error);
      return {
        categories: [],
        products: [],
        discounts: [],
        globalAddons: [],
        databaseConnected: false,
      };
    }

    const rawCategories = (catsRes.data || []) as unknown as RawCategoryRow[];
    const categories: CatalogCategory[] = rawCategories
      .filter((c) => c.is_visible !== false)
      .map((c) => ({
        id: c.id,
        slug: c.slug,
        name_ar: c.name_ar,
        name_en: c.name_en,
        description_ar: c.description_ar ?? null,
        description_en: c.description_en ?? null,
        image_url: c.image_url ?? null,
        type: c.type as CommerceCategoryType,
        display_order: c.display_order ?? 0,
        is_active: c.is_active,
        is_visible: c.is_visible ?? true,
      }));

    const categoryMap = new Map(categories.map((c) => [c.id, c]));

    const rawDiscounts = ((discsRes.data || []) as unknown as CatalogDiscount[])
      .filter((d) => !d.requires_coupon)
      .map((d) => ({
        ...d,
        discount_value: Number(d.discount_value),
        priority: Number(d.priority ?? 0),
      }));

    const rawAddons = ((addonsRes.data || []) as unknown as CatalogAddon[]).map((a) => ({
      ...a,
      price: Number(a.price),
      display_order: Number(a.display_order ?? 0),
    }));

    const globalAddons = rawAddons.filter((a) => a.product_id === null);

    const rawProducts = (prodsRes.data || []) as unknown as RawProductRow[];
    const products: CatalogProduct[] = [];

    for (const p of rawProducts) {
      if (p.is_active === false) continue;
      const cat = categoryMap.get(p.category_id);
      if (!cat) continue;

      const productType = p.product_type as CommerceProductType;
      const isCoffee = isCoffeeProductType(productType);
      const isDrink = isDrinkProductType(productType);

      const rawVariants = (p.product_variants || [])
        .filter((v) => {
          if (!v.is_available) return false;
          // Enforce 150g minimum rule strictly for coffee weight variants
          if (isCoffee && v.weight_grams !== null && v.weight_grams < MIN_PACKAGE_GRAMS) {
            return false;
          }
          if (v.track_inventory && typeof v.stock_quantity === "number" && v.stock_quantity <= 0) {
            return false;
          }
          return true;
        })
        .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));

      if (rawVariants.length === 0) continue;

      const variants: CatalogVariant[] = rawVariants.map((v) => {
        const bestDisc = resolveBestDiscount(
          rawDiscounts,
          { productId: p.id, variantId: v.id, categoryId: p.category_id },
          now
        );
        const pricing = calculateVariantPricing(Number(v.price), bestDisc);

        return {
          id: v.id,
          product_id: v.product_id,
          variant_key: v.variant_key,
          label_ar: v.label_ar,
          label_en: v.label_en,
          weight_grams: v.weight_grams ?? null,
          size_ml: v.size_ml ?? null,
          price: Number(v.price),
          sku: v.sku ?? null,
          stock_quantity: v.stock_quantity ?? null,
          track_inventory: Boolean(v.track_inventory),
          variant_type: (v.variant_type as VariantType) ?? (isDrink ? "size" : "weight"),
          is_available: v.is_available,
          display_order: v.display_order ?? 0,
          pricing,
        };
      });

      const productSpecificAddons = rawAddons.filter((a) => a.product_id === p.id);
      const applicableAddons = isDrink
        ? [...productSpecificAddons, ...globalAddons]
        : productSpecificAddons;

      const discountedVariant = variants.find((v) => v.pricing.hasDiscount);

      products.push({
        id: p.id,
        slug: p.slug,
        category_id: p.category_id,
        category_slug: cat.slug,
        category_name_ar: cat.name_ar,
        category_name_en: cat.name_en,
        name_ar: p.name_ar,
        name_en: p.name_en,
        description_ar: p.description_ar,
        description_en: p.description_en ?? null,
        image_url: p.image_url,
        additional_images: Array.isArray(p.additional_images) ? p.additional_images : [],
        sku: p.sku ?? null,
        product_type: productType,
        roast_level: p.roast_level ?? null,
        origin: p.origin ?? null,
        flavor_notes: Array.isArray(p.flavor_notes) ? p.flavor_notes : [],
        preparation_recommendations: Array.isArray(p.preparation_recommendations)
          ? p.preparation_recommendations
          : [],
        temperature_options: (Array.isArray(p.temperature_options)
          ? p.temperature_options
          : []) as TemperatureOption[],
        badge_label: p.badge_label ?? null,
        is_featured: Boolean(p.is_featured),
        is_best_seller: Boolean(p.is_best_seller),
        is_published: Boolean(p.is_published),
        is_active: true,
        display_priority: Number(p.display_priority ?? 0),
        variants,
        addons: applicableAddons,
        active_discount_label: discountedVariant?.pricing.discountLabel ?? null,
      });
    }

    return {
      categories,
      products,
      discounts: rawDiscounts,
      globalAddons,
      databaseConnected: true,
    };
  } catch (err) {
    console.error("Failed to load public catalog:", err);
    return {
      categories: [],
      products: [],
      discounts: [],
      globalAddons: [],
      databaseConnected: false,
    };
  }
}

export async function getPublishedProductBySlug(
  slug: string
): Promise<{ product: CatalogProduct | null; related: CatalogProduct[] }> {
  const cleanSlug = decodeURIComponent(slug).toLowerCase().trim();
  const catalog = await getPublicCatalog();

  const product =
    catalog.products.find(
      (p) => p.slug.toLowerCase() === cleanSlug || p.id.toLowerCase() === cleanSlug
    ) ?? null;

  if (!product) {
    return { product: null, related: [] };
  }

  const sameCat = catalog.products.filter(
    (p) => p.id !== product.id && p.category_id === product.category_id
  );
  const sameType = catalog.products.filter(
    (p) =>
      p.id !== product.id &&
      p.category_id !== product.category_id &&
      p.product_type === product.product_type
  );

  return {
    product,
    related: [...sameCat, ...sameType].slice(0, 3),
  };
}
