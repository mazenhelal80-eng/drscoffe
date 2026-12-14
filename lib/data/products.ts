// ------------------------------------------------------------------
// Package weights
// 150g is the minimum package the business sells. A weight is only shown
// for a product when that product has a real price for it in `prices`.
// Never derive a price from another weight — add the business price here
// (and the matching row in public.product_variants) to enable it.
// ------------------------------------------------------------------
export type ProductWeightKey = "150g" | "250g" | "500g" | "1000g";

export interface WeightOption {
  key: ProductWeightKey;
  grams: number;
  label: string;
  weightAr: string;
}

export const MIN_PACKAGE_GRAMS = 150;

export const WEIGHT_OPTIONS: WeightOption[] = [
  { key: "150g", grams: 150, label: "150g", weightAr: "150 جرام" },
  { key: "250g", grams: 250, label: "250g", weightAr: "ربع كيلو (250g)" },
  { key: "500g", grams: 500, label: "500g", weightAr: "نصف كيلو (500g)" },
  { key: "1000g", grams: 1000, label: "1kg", weightAr: "كيلو كامل (1kg)" },
];

/** Product-specific prices. A missing key means the weight is not sold for that product. */
export type ProductPrices = Partial<Record<ProductWeightKey, number>>;

export type ProductCategory = "el-dok-blends";

export interface ShopCategory {
  id: string;
  name: string;
  icon: string;
}

export const SHOP_CATEGORIES: ShopCategory[] = [
  { id: "all", name: "كل الأصناف", icon: "all" },
  { id: "el-dok-blends", name: "توليفات بن الدوك", icon: "blend" },
];

export type GrindKey = "whole" | "turkish" | "espresso" | "filter" | "french_press";

export interface GrindOption {
  key: GrindKey;
  labelAr: string;
  shortLabelAr: string;
  labelEn: string;
  descriptionAr: string;
}

export const DEFAULT_GRIND: GrindKey = "whole";

export const GRIND_OPTIONS: GrindOption[] = [
  {
    key: "whole",
    labelAr: "حبوب كاملة (بدون طحن)",
    shortLabelAr: "حبوب كاملة",
    labelEn: "Whole Beans",
    descriptionAr: "تحافظ على الزيوت العطرية لأطول فترة — للطحن المنزلي",
  },
  {
    key: "turkish",
    labelAr: "طحن تركي (ناعم جداً)",
    shortLabelAr: "تركي",
    labelEn: "Turkish",
    descriptionAr: "مناسب للكنكة والقهوة التركي التقليدية",
  },
  {
    key: "espresso",
    labelAr: "طحن إسبريسو (ناعم)",
    shortLabelAr: "إسبريسو",
    labelEn: "Espresso",
    descriptionAr: "مناسب لماكينات الإسبريسو والموكا بوت",
  },
  {
    key: "filter",
    labelAr: "طحن فلتر / V60 (متوسط)",
    shortLabelAr: "فلتر / V60",
    labelEn: "V60 / Filter",
    descriptionAr: "مناسب للتقطير (V60، كيمكس، أمريكان كوفي)",
  },
  {
    key: "french_press",
    labelAr: "طحن فرنش برس (خشن)",
    shortLabelAr: "فرنش برس",
    labelEn: "French Press",
    descriptionAr: "مناسب للمكبس الفرنسي والتخمير البارد",
  },
];

export interface Product {
  id: string;
  alias?: string;
  name_ar: string;
  name_en: string;
  category: ProductCategory;
  categoryLabel: string;
  description_ar: string;
  description_en: string;
  image: string;
  featured: boolean;
  badgeLabel?: string;
  roastLevel: string;
  prices: ProductPrices;
  /** Country of origin — only for single-origin products. */
  origin?: string;
  /** Short taste tags, taken from the product description (no invented claims). */
  tasteNotes?: string[];
  /** Grinds the product is explicitly made for (from its name / legacy slug). */
  recommendedGrinds?: GrindKey[];
}

export const PRODUCTS: Product[] = [
  {
    id: "blend-kaif-el-doctor",
    alias: "drs-special-blend",
    name_ar: "توليفة كيف الدكتور",
    name_en: "DR's Special Blend",
    category: "el-dok-blends",
    categoryLabel: "توليفات بن الدوك",
    description_ar: "توليفة كافيين عالٍ ونسبة أرابيكا جيدة — حموضة معتدلة وطعم رائع لآخر رشفة في الكوب.",
    description_en: "High caffeine & good Arabica — balanced acidity and amazing taste to the last sip.",
    image: "/images/blends/blend-kaif-el-doctor.jpg",
    featured: true,
    badgeLabel: "توقيع الدكتور",
    roastLevel: "تحميص خاص متقن",
    tasteNotes: ["كافيين عالٍ", "أرابيكا جيدة", "حموضة معتدلة"],
    prices: { "150g": 132, "250g": 220, "500g": 440, "1000g": 880 },
  },
  {
    id: "blend-caffeine",
    alias: "caffeine-blend",
    name_ar: "توليفة الكافيين",
    name_en: "The Caffeine Blend",
    category: "el-dok-blends",
    categoryLabel: "توليفات بن الدوك",
    description_ar: "كافيين عالٍ، وشـي وقوام كثيف ومرارة محسومة.",
    description_en: "High caffeine, rich crema, heavy body & bold bitterness.",
    image: "/images/blends/blend-caffeine.jpg",
    featured: true,
    badgeLabel: "الأعلى كافيين",
    roastLevel: "تحميص داكن متوسط",
    tasteNotes: ["كافيين عالٍ", "قوام كثيف", "مرارة واضحة"],
    prices: { "150g": 96, "250g": 160, "500g": 320, "1000g": 640 },
  },
  {
    id: "blend-el-kaif-el-mawzoon",
    alias: "balanced-blend",
    name_ar: "توليفة الكيف الموزون",
    name_en: "The Balanced Blend",
    category: "el-dok-blends",
    categoryLabel: "توليفات بن الدوك",
    description_ar: "كافيين موزون، وسط وقوام موزون ومرارة متوسطة.",
    description_en: "Balanced caffeine, medium body & moderate bitterness.",
    image: "/images/blends/blend-el-kaif-el-mawzoon.jpg",
    featured: true,
    badgeLabel: "الأكثر توازناً",
    roastLevel: "تحميص متوسط متزن",
    tasteNotes: ["كافيين موزون", "قوام متوسط", "مرارة متوسطة"],
    prices: { "150g": 108, "250g": 180, "500g": 360, "1000g": 720 },
  },
  {
    id: "blend-kaif-el-nokhba",
    alias: "elite-blend",
    name_ar: "توليفة كيف النخبة",
    name_en: "The Elite Blend",
    category: "el-dok-blends",
    categoryLabel: "توليفات بن الدوك",
    description_ar: "نسبة أرابيكا عالية — حموضة واضحة وطعم خرافي وشهي وقوام أخف.",
    description_en: "High Arabica — vibrant acidity, phenomenal taste, lighter body.",
    image: "/images/blends/blend-kaif-el-nokhba.jpg",
    featured: true,
    badgeLabel: "VIP",
    roastLevel: "تحميص أرابيكا فاخر",
    tasteNotes: ["أرابيكا عالية", "حموضة واضحة", "قوام أخف"],
    prices: { "150g": 144, "250g": 240, "500g": 480, "1000g": 960 },
  },
];

export const FEATURED_PRODUCTS = PRODUCTS.filter((p) => p.featured);

export function formatPrice(amount: number): string {
  const rounded = Math.round(amount * 100) / 100;
  const formatted = Number.isInteger(rounded)
    ? rounded.toString()
    : rounded.toFixed(2).replace(/0$/, "");
  return `${formatted} ج.م`;
}

/**
 * Returns only the weight variants configured for this specific product,
 * strictly enforcing the minimum 150g package rule.
 */
export function getAvailableWeights(product: Product): WeightOption[] {
  return WEIGHT_OPTIONS.filter((opt) => {
    if (opt.grams < MIN_PACKAGE_GRAMS) return false;
    const price = product.prices[opt.key];
    return typeof price === "number" && price > 0;
  });
}

/**
 * Returns the smallest available weight for a product (150g when configured).
 */
export function getDefaultWeight(product: Product): ProductWeightKey {
  const available = getAvailableWeights(product);
  return available[0]?.key ?? "250g";
}

/**
 * Retrieves the exact configured price for a product's weight variant.
 */
export function getVariantPrice(product: Product, weight: ProductWeightKey): number {
  const price = product.prices[weight];
  if (typeof price === "number" && price > 0) return price;
  const fallbackWeight = getDefaultWeight(product);
  return product.prices[fallbackWeight] ?? 0;
}

/**
 * Returns the minimum configured price for a product (used for sorting).
 */
export function getMinProductPrice(product: Product): number {
  const available = getAvailableWeights(product);
  if (available.length === 0) return 0;
  return Math.min(...available.map((opt) => product.prices[opt.key] ?? Infinity));
}

export function getWeightOption(key: string): WeightOption | undefined {
  return WEIGHT_OPTIONS.find((w) => w.key === key);
}

export function getWeightLabel(key: string): string {
  return getWeightOption(key)?.label ?? key;
}

export function getWeightArabicLabel(key: string): string {
  return getWeightOption(key)?.weightAr ?? key;
}

export function getWeightGrams(key: string): number {
  return getWeightOption(key)?.grams ?? 0;
}

export function formatTotalWeight(grams: number): string {
  if (grams <= 0) return "0 جرام";
  if (grams >= 1000) {
    const kg = grams / 1000;
    const formatted = Number.isInteger(kg) ? kg.toString() : kg.toFixed(2).replace(/0$/, "");
    return `${formatted} كجم (${grams} جرام)`;
  }
  return `${grams} جرام`;
}

export function getGrindOption(key: string): GrindOption {
  return GRIND_OPTIONS.find((g) => g.key === key) ?? GRIND_OPTIONS[0];
}

export function isValidGrindKey(key: unknown): key is GrindKey {
  return typeof key === "string" && GRIND_OPTIONS.some((g) => g.key === key);
}

export function isValidWeightForProduct(product: Product, weight: unknown): weight is ProductWeightKey {
  if (typeof weight !== "string") return false;
  return getAvailableWeights(product).some((opt) => opt.key === weight);
}

export function getProductBySlug(slug: string): Product | undefined {
  const cleanSlug = decodeURIComponent(slug).toLowerCase().trim();
  return PRODUCTS.find(
    (p) => p.id.toLowerCase() === cleanSlug || (p.alias && p.alias.toLowerCase() === cleanSlug)
  );
}

export function getAllProductSlugs(): string[] {
  return PRODUCTS.map((p) => p.id);
}

export function getRelatedProducts(productId: string, limit = 3): Product[] {
  const current = PRODUCTS.find((p) => p.id === productId);
  if (!current) return PRODUCTS.slice(0, limit);

  // First prioritize same category products
  const sameCategory = PRODUCTS.filter(
    (p) => p.id !== productId && p.category === current.category
  );

  // Then fill with other products if needed
  if (sameCategory.length < limit) {
    const others = PRODUCTS.filter(
      (p) => p.id !== productId && p.category !== current.category
    );
    return [...sameCategory, ...others].slice(0, limit);
  }

  return sameCategory.slice(0, limit);
}
