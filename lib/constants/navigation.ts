export interface NavItem {
  label: string;
  href: string;
  description?: string;
}

export const MAIN_NAV_ITEMS: NavItem[] = [
  { label: "الرئيسية", href: "/" },
  { label: "متجر البن", href: "/shop" },
  { label: "المشروبات", href: "/drinks" },
  { label: "من نحن", href: "/about" },
  { label: "الجملة", href: "/wholesale" },
  { label: "التوصيل", href: "/delivery" },
  { label: "تواصل معنا", href: "/contact" },
];

export const COFFEE_CATEGORIES: NavItem[] = [
  { label: "بن برازيلي سانتوس", href: "/shop" },
  { label: "بن كولومبي سوبريمو", href: "/shop" },
  { label: "بن إثيوبي يرغاتشيف", href: "/shop" },
  { label: "خلطة DR's الخاصة", href: "/shop" },
  { label: "إسبريسو ومشروبات القهوة المثلجة", href: "/shop" },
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
