export interface NavItem {
  label: string;
  href: string;
  description?: string;
}

export const MAIN_NAV_ITEMS: NavItem[] = [
  { label: "الرئيسية", href: "/" },
  { label: "توليفات بن الدوك", href: "/shop" },
  { label: "المشروبات", href: "/drinks" },
  { label: "من نحن", href: "/about" },
  { label: "الجملة", href: "/wholesale" },
  { label: "التوصيل", href: "/delivery" },
  { label: "تواصل معنا", href: "/contact" },
];

export const COFFEE_CATEGORIES: NavItem[] = [
  { label: "توليفة كيف الدكتور", href: "/shop/blend-kaif-el-doctor" },
  { label: "توليفة الكافيين", href: "/shop/blend-caffeine" },
  { label: "توليفة الكيف الموزون", href: "/shop/blend-el-kaif-el-mawzoon" },
  { label: "توليفة كيف النخبة", href: "/shop/blend-kaif-el-nokhba" },
  { label: "قائمة المشروبات", href: "/drinks" },
];

export const BRAND_INFO = {
  name: "DR's Coffee",
  nameAr: "دكتورز كوفي",
  tagline: "قهوة في السادات يعني DR's Coffee.",
  description:
    "نقدم تجربة قهوة استثنائية قائمة على جودة الحبوب المختارة، والتحميص المتقن، وحسن الضيافة في قلب مدينة السادات.",
  phone: "01038314642",
  phoneFormatted: "01038314642",
  whatsappUrl: "https://wa.me/201038314642",
  location: "تروفال مول، مدينة السادات (عرض الخريطة)",
  mapsUrl: "https://maps.app.goo.gl/tNcJErwqYWqJ8wgA6",
  deliveryNote: "توصيل محلي سريع داخل مدينة السادات",
  operatingHours: "يومياً: استقبال الطلبات والتوصيل السريع",
  copyrightYear: 2026,
  brandSystemVersion: "DR's Coffee Brand System v1.0 — sadat city",
} as const;
