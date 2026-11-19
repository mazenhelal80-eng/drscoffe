export type ProductWeightKey = "250g" | "500g" | "1000g";

export interface WeightOption {
  key: ProductWeightKey;
  label: string;
  weightAr: string;
}

export const WEIGHT_OPTIONS: WeightOption[] = [
  { key: "250g", label: "250g", weightAr: "ربع كيلو (250g)" },
  { key: "500g", label: "500g", weightAr: "نصف كيلو (500g)" },
  { key: "1000g", label: "1kg", weightAr: "كيلو كامل (1kg)" },
];

export interface ProductPrices {
  "250g": number;
  "500g": number;
  "1000g": number;
}

export type ProductCategory = "blended-plain" | "pure-origin" | "mixed-blended";

export interface ShopCategory {
  id: string;
  name: string;
  icon: string;
}

export const SHOP_CATEGORIES: ShopCategory[] = [
  { id: "all", name: "كل الأصناف", icon: "☕" },
  { id: "blended-plain", name: "توليفات الكيف (سادة)", icon: "✨" },
  { id: "pure-origin", name: "بن أحادي المصدر", icon: "🌍" },
  { id: "mixed-blended", name: "إسبريسو وتحميص داكن", icon: "🔥" },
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
}

export const PRODUCTS: Product[] = [
  {
    id: "caffeine-blend",
    name_ar: "توليفة الكافيين",
    name_en: "The Caffeine Blend",
    category: "blended-plain",
    categoryLabel: "توليفات الكيف (سادة)",
    description_ar: "كافيين عالٍ، وشـي وقوام كثيف ومرارة محسومة.",
    description_en: "High caffeine, rich crema, heavy body & bold bitterness.",
    image: "/images/products/caffeine-blend.jpg",
    featured: true,
    roastLevel: "تحميص داكن متوسط",
    prices: { "250g": 160, "500g": 320, "1000g": 640 },
  },
  {
    id: "balanced-blend",
    name_ar: "الكيف الموزون",
    name_en: "The Balanced Blend",
    category: "blended-plain",
    categoryLabel: "توليفات الكيف (سادة)",
    description_ar: "كافيين موزون، وسط وقوام موزون ومرارة متوسطة.",
    description_en: "Balanced caffeine, medium body & moderate bitterness.",
    image: "/images/products/balanced-blend.jpg",
    featured: true,
    roastLevel: "تحميص متوسط متزن",
    prices: { "250g": 180, "500g": 360, "1000g": 720 },
  },
  {
    id: "drs-special-blend",
    alias: "house-blend",
    name_ar: "كيف الدكتور",
    name_en: "DR's Special Blend",
    category: "blended-plain",
    categoryLabel: "توليفات الكيف (سادة)",
    description_ar: "توليفة كافيين عالٍ ونسبة أرابيكا جيدة - حموضة معتدلة وطعم رائع لآخر رشفة في الكوب.",
    description_en: "High caffeine & good Arabica - balanced acidity and amazing taste to the last sip.",
    image: "/images/products/drs-special-blend.jpg",
    featured: true,
    badgeLabel: "توقيع الدكتور",
    roastLevel: "تحميص خاص متقن",
    prices: { "250g": 220, "500g": 440, "1000g": 880 },
  },
  {
    id: "elite-blend",
    name_ar: "كيف النخبة",
    name_en: "The Elite Blend",
    category: "blended-plain",
    categoryLabel: "توليفات الكيف (سادة)",
    description_ar: "نسبة أرابيكا عالية - حموضة واضحة وطعم خرافي وشهي وقوام أقل.",
    description_en: "High Arabica - vibrant acidity, phenomenal taste, lighter body.",
    image: "/images/products/elite-blend.jpg",
    featured: true,
    badgeLabel: "VIP",
    roastLevel: "تحميص أرابيكا فاخر",
    prices: { "250g": 240, "500g": 480, "1000g": 960 },
  },
  {
    id: "colombian",
    alias: "colombia-supremo",
    name_ar: "كولومبي",
    name_en: "Colombian",
    category: "pure-origin",
    categoryLabel: "بن أحادي المصدر",
    description_ar: "حموضة وحلاوة متوازنة مع إيحاءات فاخرة.",
    description_en: "Balanced acidity and sweetness with premium notes.",
    image: "/images/products/colombian.jpg",
    featured: true,
    roastLevel: "تحميص متوسط-فاتح",
    prices: { "250g": 272.5, "500g": 545, "1000g": 1090 },
  },
  {
    id: "ethiopian",
    alias: "ethiopia-yirgacheffe",
    name_ar: "حبشي (إثيوبي)",
    name_en: "Ethiopian",
    category: "pure-origin",
    categoryLabel: "بن أحادي المصدر",
    description_ar: "نكهات غنية وحموضة فاكهية مميزة.",
    description_en: "Rich flavors and distinctive fruity acidity.",
    image: "/images/products/ethiopian.jpg",
    featured: true,
    roastLevel: "تحميص فاتح فاكهي",
    prices: { "250g": 187.5, "500g": 375, "1000g": 750 },
  },
  {
    id: "brazilian",
    alias: "brazil-santos",
    name_ar: "برازيلي",
    name_en: "Brazilian",
    category: "pure-origin",
    categoryLabel: "بن أحادي المصدر",
    description_ar: "قوام ثقيل وطعم غني مع إيحاءات المكسرات.",
    description_en: "Heavy body and rich taste with nutty undertones.",
    image: "/images/products/brazilian.jpg",
    featured: true,
    roastLevel: "تحميص متوسط شوكولاتة",
    prices: { "250g": 187.5, "500g": 375, "1000g": 750 },
  },
  {
    id: "dark-roast",
    alias: "turkish-blend",
    name_ar: "قهوة تحميص غامق",
    name_en: "Dark Roast Coffee",
    category: "mixed-blended",
    categoryLabel: "توليفات خاصة ومحمصة",
    description_ar: "تحميص داكن قوي غني بالزيوت الطبيعية والنكهة المكثفة.",
    description_en: "Intense dark roast, rich in natural oils and bold flavor.",
    image: "/images/products/dark-roast.jpg",
    featured: false,
    roastLevel: "تحميص داكن (Dark Roast)",
    prices: { "250g": 205, "500g": 410, "1000g": 820 },
  },
  {
    id: "espresso-30-70",
    alias: "espresso-blend",
    name_ar: "إسبريسو ٣٠/٧٠",
    name_en: "Espresso 30/70",
    category: "mixed-blended",
    categoryLabel: "توليفات خاصة ومحمصة",
    description_ar: "مزيج إسبريسو مثالي يجمع القوام والروعة والنشاط.",
    description_en: "Perfect espresso blend for rich crema and energy.",
    image: "/images/products/espresso-30-70.jpg",
    featured: true,
    roastLevel: "تحميص إسبريسو غني",
    prices: { "250g": 240, "500g": 480, "1000g": 960 },
  },
  {
    id: "espresso-100",
    name_ar: "إسبريسو ١٠٠٪ أرابيكا",
    name_en: "Espresso 100%",
    category: "mixed-blended",
    categoryLabel: "توليفات خاصة ومحمصة",
    description_ar: "إسبريسو فاخر نقي ومميز لعشاق النكهة الكلاسيكية.",
    description_en: "Premium pure espresso for authentic flavor lovers.",
    image: "/images/products/espresso-100.jpg",
    featured: true,
    badgeLabel: "100% Arabica",
    roastLevel: "تحميص إسبريسو نقي",
    prices: { "250g": 450, "500g": 900, "1000g": 1800 },
  },
];

export const FEATURED_PRODUCTS = PRODUCTS.filter((p) => p.featured);

export function formatPrice(amount: number): string {
  const formatted = Number.isInteger(amount) ? amount.toString() : amount.toFixed(1);
  return `${formatted} ج.م`;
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
