// ==============================================================================
// DR's Coffee — Centralized Pricing & Discount Service
// File: lib/services/pricing.ts
// Shared by Catalog, Product Details, Cart, Checkout, WhatsApp, and Admin.
// Never stacks discounts; enforces active status and start/end date windows.
// ==============================================================================

import type {
  CatalogAddon,
  CatalogDiscount,
  ResolvedVariantPricing,
} from "@/types/commerce";

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Checks whether a discount is currently active within its [starts_at, ends_at] window.
 */
export function isDiscountActiveAt(
  discount: CatalogDiscount,
  now: Date = new Date()
): boolean {
  if (!discount.is_active) return false;
  const nowMs = now.getTime();
  if (discount.starts_at) {
    const startMs = new Date(discount.starts_at).getTime();
    if (!Number.isNaN(startMs) && startMs > nowMs) return false;
  }
  if (discount.ends_at) {
    const endMs = new Date(discount.ends_at).getTime();
    if (!Number.isNaN(endMs) && endMs < nowMs) return false;
  }
  return true;
}

/**
 * Resolves the single highest-precedence active discount for a product/variant.
 * Precedence: variant-specific (4) > product-specific (3) > category-specific (2) > global (1),
 * then priority DESC. Prevents discount stacking.
 */
export function resolveBestDiscount(
  discounts: CatalogDiscount[],
  target: { productId: string; variantId: string; categoryId: string },
  now: Date = new Date()
): CatalogDiscount | null {
  let best: CatalogDiscount | null = null;
  let bestSpecificity = -1;

  for (const disc of discounts) {
    // Coupon-only offers must NEVER be applied automatically
    if (disc.requires_coupon) continue;
    if (!isDiscountActiveAt(disc, now)) continue;

    let specificity = 0;
    if (disc.variant_id && disc.variant_id === target.variantId) {
      specificity = 4;
    } else if (!disc.variant_id && disc.product_id && disc.product_id === target.productId) {
      specificity = 3;
    } else if (
      !disc.variant_id &&
      !disc.product_id &&
      disc.category_id &&
      disc.category_id === target.categoryId
    ) {
      specificity = 2;
    } else if (!disc.variant_id && !disc.product_id && !disc.category_id) {
      specificity = 1;
    } else {
      continue;
    }

    if (
      !best ||
      specificity > bestSpecificity ||
      (specificity === bestSpecificity && disc.priority > best.priority)
    ) {
      best = disc;
      bestSpecificity = specificity;
    }
  }

  return best;
}

/**
 * Calculates original price, discount amount, and final price for a variant.
 */
export function calculateVariantPricing(
  originalPrice: number,
  discount: CatalogDiscount | null
): ResolvedVariantPricing {
  const safeOriginal = Math.max(0, roundMoney(Number(originalPrice) || 0));

  if (!discount || safeOriginal <= 0) {
    return {
      originalPrice: safeOriginal,
      finalPrice: safeOriginal,
      discountAmount: 0,
      discountLabel: null,
      discountId: null,
      hasDiscount: false,
    };
  }

  let discountAmount = 0;
  if (discount.discount_type === "percentage") {
    const pct = Math.min(100, Math.max(0, Number(discount.discount_value) || 0));
    discountAmount = roundMoney((safeOriginal * pct) / 100);
  } else {
    const fixed = Math.max(0, Number(discount.discount_value) || 0);
    discountAmount = roundMoney(Math.min(safeOriginal, fixed));
  }

  const finalPrice = roundMoney(Math.max(0, safeOriginal - discountAmount));

  return {
    originalPrice: safeOriginal,
    finalPrice,
    discountAmount,
    discountLabel: discountAmount > 0 ? discount.display_label : null,
    discountId: discountAmount > 0 ? discount.id : null,
    hasDiscount: discountAmount > 0,
  };
}

/**
 * Computes line-level totals including extras/add-ons and package quantity.
 */
export function calculateCartLineTotals(
  originalUnitPrice: number,
  discountAmountPerUnit: number,
  addons: Pick<CatalogAddon, "price">[],
  quantity: number
) {
  const safeQty = Math.max(1, Math.floor(quantity));
  const safeOrig = Math.max(0, roundMoney(originalUnitPrice));
  const safeDisc = Math.min(safeOrig, Math.max(0, roundMoney(discountAmountPerUnit)));
  const addonsUnitTotal = roundMoney(
    addons.reduce((sum, a) => sum + Math.max(0, Number(a.price) || 0), 0)
  );
  const unitPrice = roundMoney(Math.max(0, safeOrig - safeDisc) + addonsUnitTotal);

  return {
    addonsUnitTotal,
    unitPrice,
    lineOriginalTotal: roundMoney((safeOrig + addonsUnitTotal) * safeQty),
    lineDiscountTotal: roundMoney(safeDisc * safeQty),
    lineTotal: roundMoney(unitPrice * safeQty),
  };
}

/**
 * Compares a coupon discount against the cart's automatic discount total.
 * Strictly non-stacking: applies coupon ONLY if it yields a greater discount.
 */
export function compareCouponVsAutoDiscount(params: {
  baseSubtotal: number;
  autoDiscountTotal: number;
  couponType: "percentage" | "fixed";
  couponValue: number;
}): {
  couponDiscountTotal: number;
  winner: "coupon" | "automatic";
  savingsApplied: number;
} {
  const safeBase = Math.max(0, roundMoney(params.baseSubtotal));
  const safeAuto = Math.max(0, roundMoney(params.autoDiscountTotal));

  const couponDiscountTotal =
    params.couponType === "percentage"
      ? roundMoney((safeBase * Math.min(100, Math.max(0, params.couponValue))) / 100)
      : roundMoney(Math.min(safeBase, Math.max(0, params.couponValue)));

  if (couponDiscountTotal > safeAuto) {
    return {
      couponDiscountTotal,
      winner: "coupon",
      savingsApplied: couponDiscountTotal,
    };
  }

  return {
    couponDiscountTotal: 0,
    winner: "automatic",
    savingsApplied: safeAuto,
  };
}
