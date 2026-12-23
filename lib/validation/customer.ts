// ==============================================================================
// DR's Coffee — Customer Validation, Phone Normalization & Coupon Code Helpers
// File: lib/validation/customer.ts
// Shared by registration API, checkout, coupon preview, and frontend forms.
// ==============================================================================

export const EGYPT_PHONE_REGEX = /^01[0125][0-9]{8}$/;
export const STRICT_UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const SAFE_SLUG_REGEX = /^[a-z0-9\u0600-\u06FF_-]{1,120}$/i;
export const CONSENT_VERSION = "v1";

export function isStrictUuid(value: string): boolean {
  return STRICT_UUID_REGEX.test(value.trim());
}

export function isSafeSlug(value: string): boolean {
  return SAFE_SLUG_REGEX.test(value.trim());
}

/**
 * Converts Eastern Arabic / Persian digits (٠-٩, ۰-۹) to standard Latin digits.
 */
export function normalizeDigits(input: string): string {
  return input
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776));
}

/**
 * Normalizes an Egyptian mobile number to the 11-digit local format (01XXXXXXXXX).
 */
export function normalizeEgyptianPhone(input: string): string {
  const clean = normalizeDigits(input).replace(/[\s\-().]/g, "");
  if (clean.startsWith("+200")) return clean.slice(3);
  if (clean.startsWith("+20") && clean.length === 13) return `0${clean.slice(3)}`;
  if (clean.startsWith("00200")) return clean.slice(4);
  if (clean.startsWith("0020") && clean.length === 14) return `0${clean.slice(4)}`;
  if (clean.startsWith("20") && clean.length === 12) return `0${clean.slice(2)}`;
  return clean;
}

export function validateEgyptianPhone(input: string): boolean {
  return EGYPT_PHONE_REGEX.test(normalizeEgyptianPhone(input));
}

export function maskPhone(phone: string | null | undefined): string {
  if (!phone) return "—";
  const normalized = normalizeEgyptianPhone(phone);
  if (normalized.length === 11) {
    return `${normalized.slice(0, 3)}****${normalized.slice(7)}`;
  }
  return "****";
}

export function normalizeCouponCode(input: string): string {
  return normalizeDigits(input).trim().toUpperCase().replace(/\s+/g, "");
}

export interface CustomerRegistrationErrors {
  fullName?: string;
  phone?: string;
  address?: string;
}

export function validateCustomerRegistrationInput(input: {
  fullName: string;
  phone: string;
  address: string;
}): {
  valid: boolean;
  errors: CustomerRegistrationErrors;
  normalized: { fullName: string; phone: string; address: string };
} {
  const fullName = input.fullName.trim().replace(/\s+/g, " ");
  const phone = normalizeEgyptianPhone(input.phone);
  const address = input.address.trim().replace(/\s+/g, " ");
  const errors: CustomerRegistrationErrors = {};

  if (!fullName || fullName.length < 3) {
    errors.fullName = "يرجى كتابة الاسم بالكامل (3 أحرف على الأقل).";
  } else if (fullName.length > 100) {
    errors.fullName = "الاسم طويل جداً (الحد الأقصى 100 حرف).";
  }

  if (!input.phone.trim()) {
    errors.phone = "يرجى إدخال رقم الموبايل المصري.";
  } else if (!EGYPT_PHONE_REGEX.test(phone)) {
    errors.phone =
      "يرجى إدخال رقم موبايل مصري صحيح (11 رقماً يبدأ بـ 010 أو 011 أو 012 أو 015).";
  }

  if (!address || address.length < 5) {
    errors.address = "يرجى إدخال العنوان بالتفصيل (5 أحرف على الأقل).";
  } else if (address.length > 300) {
    errors.address = "العنوان طويل جداً (الحد الأقصى 300 حرف).";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    normalized: { fullName, phone, address },
  };
}

/**
 * Returns the first name only for privacy-friendly greeting UI.
 */
export function getFirstName(fullName: string | null | undefined): string {
  if (!fullName) return "عميلنا العزيز";
  const first = fullName.trim().split(/\s+/)[0];
  return first || "عميلنا العزيز";
}
