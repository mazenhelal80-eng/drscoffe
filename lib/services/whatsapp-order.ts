// ==============================================================================
// DR's Coffee — Reusable WhatsApp Order Service (Coffee + Drinks + Discounts)
// File: lib/services/whatsapp-order.ts
// Formats structured Arabic order summaries and generates encoded WhatsApp URLs
// using the official configured business WhatsApp number.
// ==============================================================================

import { BRAND_INFO } from "@/lib/constants/navigation";
import {
  GrindKey,
  formatPrice,
  formatTotalWeight,
  getGrindOption,
} from "@/lib/data/products";
import {
  type CommerceProductType,
  type SelectedCartAddon,
  type TemperatureOption,
  isDrinkProductType,
} from "@/types/commerce";

export interface WhatsAppOrderItem {
  productNameAr: string;
  productType: CommerceProductType;
  variantLabelAr: string;
  weightGrams: number | null;
  grind?: GrindKey;
  temperature?: TemperatureOption;
  addons?: SelectedCartAddon[];
  quantity: number;
  originalUnitPrice: number;
  discountAmountPerUnit: number;
  discountLabel?: string | null;
  unitPrice: number;
  lineTotal: number;
}

export interface WhatsAppCustomerInfo {
  fullName: string;
  phone: string;
  area: string;
  address: string;
  buildingAndApartment?: string;
  deliveryInstructions?: string;
  orderNotes?: string;
}

export interface WhatsAppOrderPayload {
  customer: WhatsAppCustomerInfo;
  items: WhatsAppOrderItem[];
  originalSubtotal?: number;
  discountTotal?: number;
  subtotal: number;
  deliveryFee?: number | null;
  orderNumber?: string | null;
  couponCode?: string | null;
  couponDiscountTotal?: number;
}

export function formatEgyptPhoneInternational(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, "");
  if (digits.startsWith("20") && digits.length === 12) return digits;
  if (digits.startsWith("0020") && digits.length === 14) return digits.slice(2);
  if (digits.startsWith("0") && digits.length === 11) return `2${digits}`;
  return digits;
}

export const WhatsAppOrderService = {
  getBusinessWhatsAppNumber(): string {
    return formatEgyptPhoneInternational(BRAND_INFO.phone);
  },

  buildOrderMessage(payload: WhatsAppOrderPayload): string {
    const {
      customer,
      items,
      originalSubtotal,
      discountTotal = 0,
      subtotal,
      deliveryFee,
      orderNumber,
      couponCode,
      couponDiscountTotal = 0,
    } = payload;

    const totalCoffeeGrams = items.reduce(
      (sum, item) => sum + (item.weightGrams ? item.weightGrams * item.quantity : 0),
      0
    );

    const lines: string[] = [];

    lines.push("أهلاً Doctor's Coffee ☕");
    lines.push("");
    lines.push("عايز أأكد الأوردر التالي:");

    if (orderNumber) {
      lines.push(`رقم الطلب المبدئي: ${orderNumber}`);
    }

    lines.push("");
    lines.push("بيانات العميل:");
    lines.push(`الاسم: ${customer.fullName.trim()}`);
    lines.push(`رقم الموبايل: ${customer.phone.trim()}`);
    lines.push(`المنطقة: ${customer.area.trim()}`);
    lines.push(`العنوان: ${customer.address.trim()}`);

    if (customer.buildingAndApartment?.trim()) {
      lines.push(`العمارة / الشقة: ${customer.buildingAndApartment.trim()}`);
    }
    if (customer.deliveryInstructions?.trim()) {
      lines.push(`تعليمات التوصيل: ${customer.deliveryInstructions.trim()}`);
    }

    lines.push("");
    lines.push("تفاصيل الأوردر:");

    items.forEach((item, index) => {
      const isDrink = isDrinkProductType(item.productType);

      lines.push("");
      lines.push(`${index + 1}. ${item.productNameAr}`);
      lines.push(`- ${isDrink ? "الحجم" : "الوزن"}: ${item.variantLabelAr}`);

      if (!isDrink && item.grind) {
        lines.push(`- الطحن: ${getGrindOption(item.grind).labelAr}`);
      }
      if (isDrink && item.temperature) {
        lines.push(`- التقديم: ${item.temperature === "hot" ? "ساخن (Hot)" : "مثلج (Iced)"}`);
      }
      if (item.addons && item.addons.length > 0) {
        const extrasText = item.addons
          .map((a) => `${a.name_ar} (+${formatPrice(a.price)})`)
          .join("، ");
        lines.push(`- الإضافات: ${extrasText}`);
      }

      lines.push(`- الكمية: ${item.quantity}`);

      if (item.discountAmountPerUnit > 0) {
        lines.push(`- السعر الأصلي: ${formatPrice(item.originalUnitPrice)}`);
        lines.push(
          `- الخصم: ${formatPrice(item.discountAmountPerUnit)}${item.discountLabel ? ` (${item.discountLabel})` : ""}`
        );
      }

      lines.push(`- سعر الوحدة النهائي: ${formatPrice(item.unitPrice)}`);
      lines.push(`- الإجمالي: ${formatPrice(item.lineTotal)}`);
    });

    lines.push("");
    lines.push("ملخص الحساب:");
    if (discountTotal > 0 && originalSubtotal) {
      lines.push(`- المجموع قبل الخصم: ${formatPrice(originalSubtotal)}`);
      if (couponCode && couponDiscountTotal > 0) {
        lines.push(`- كوبون الخصم (${couponCode}): -${formatPrice(couponDiscountTotal)}`);
      } else {
        lines.push(`- إجمالي الخصم والتوفير: -${formatPrice(discountTotal)}`);
      }
    }
    lines.push(`- إجمالي المنتجات: ${formatPrice(subtotal)}`);

    if (totalCoffeeGrams > 0) {
      lines.push(`- إجمالي وزن القهوة: ${formatTotalWeight(totalCoffeeGrams)}`);
    }

    if (typeof deliveryFee === "number" && deliveryFee >= 0) {
      lines.push(`- التوصيل: ${formatPrice(deliveryFee)}`);
      lines.push(`- الإجمالي النهائي: ${formatPrice(subtotal + deliveryFee)}`);
    } else {
      lines.push("- التوصيل: سيتم تأكيده من الفرع حسب المنطقة");
      lines.push("- الإجمالي النهائي: يُحدَّد بعد تأكيد التوصيل");
    }

    if (customer.orderNotes?.trim()) {
      lines.push("");
      lines.push("ملاحظات:");
      lines.push(customer.orderNotes.trim());
    }

    lines.push("");
    lines.push("شكراً لثقتكم في Doctor's Coffee ❤️");

    return lines.join("\n");
  },

  buildWhatsAppUrl(payload: WhatsAppOrderPayload): string {
    const phone = this.getBusinessWhatsAppNumber();
    const message = this.buildOrderMessage(payload);
    return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  },
};
