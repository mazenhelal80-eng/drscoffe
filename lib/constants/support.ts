// ==============================================================================
// DR's Coffee — Developer Credit & Technical Support Configuration
// File: lib/constants/support.ts
// Single source of truth for developer signature and WhatsApp technical support.
// ==============================================================================

export const DEVELOPER_CREDIT = {
  name: "Mazen Helal",
  shortCredit: "Developed by Mazen Helal",
  fullCredit: "Developed with care by Mazen Helal",
} as const;

export const TECH_SUPPORT = {
  displayNameAr: "الدعم الفني",
  ctaLabelAr: "تواصل معنا عبر واتساب",
  localPhone: "01091892630",
  internationalPhone: "201091892630",
  defaultMessageAr:
    "مرحباً، أحتاج إلى مساعدة فنية بخصوص نظام Doctor's Coffee.",
  getWhatsAppUrl(customMessage?: string): string {
    const message = customMessage?.trim() || this.defaultMessageAr;
    return `https://wa.me/${this.internationalPhone}?text=${encodeURIComponent(message)}`;
  },
} as const;
