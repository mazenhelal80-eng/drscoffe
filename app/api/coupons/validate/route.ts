// ==============================================================================
// DR's Coffee — Coupon Preview & Validation API (Server-Side, Non-Stacking)
// File: app/api/coupons/validate/route.ts
// Safe UUID/slug lookups (zero PostgREST .or() interpolation), active product
// enforcement, variantId + variantKey verification, and consistent per-unit
// monetary rounding matching create_order_v1.
// ==============================================================================

import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase/admin";
import { checkDurableRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { getRecognizedCustomer } from "@/lib/security/customer-identity";
import {
  isSafeSlug,
  isStrictUuid,
  normalizeCouponCode,
  normalizeEgyptianPhone,
  validateEgyptianPhone,
} from "@/lib/validation/customer";
import {
  calculateVariantPricing,
  resolveBestDiscount,
  roundMoney,
} from "@/lib/services/pricing";
import type { CatalogDiscount } from "@/types/commerce";

interface PreviewItem {
  productId?: unknown;
  variantId?: unknown;
  variantKey?: unknown;
  quantity?: unknown;
}

export async function POST(request: Request) {
  try {
    const clientIp = getClientIp(request.headers);
    const limit = await checkDurableRateLimit(`coupon_val:${clientIp}`, {
      limit: 20,
      windowSeconds: 300,
    });
    if (!limit.success) {
      return NextResponse.json(
        {
          valid: false,
          reason: "rate_limited",
          message: "تم تجاوز عدد محاولات التحقق. يرجى الانتظار بضع دقائق.",
        },
        { status: 429 }
      );
    }

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        { valid: false, reason: "invalid_request", message: "صيغة البيانات غير صحيحة." },
        { status: 400 }
      );
    }

    const code = normalizeCouponCode(typeof body.code === "string" ? body.code : "");
    const items = Array.isArray(body.items) ? (body.items as PreviewItem[]) : [];

    if (!code || code.length < 6 || code.length > 32) {
      return NextResponse.json(
        { valid: false, reason: "invalid_code", message: "يرجى إدخال كود كوبون صحيح." },
        { status: 400 }
      );
    }

    if (items.length === 0) {
      return NextResponse.json(
        { valid: false, reason: "empty_cart", message: "السلة فارغة. أضف منتجات أولاً لتطبيق الكوبون." },
        { status: 400 }
      );
    }

    // Resolve customer via signed cookie OR validated phone number input
    const recognized = await getRecognizedCustomer();
    const rawPhone = typeof body.phone === "string" ? body.phone : "";
    const providedPhone = validateEgyptianPhone(rawPhone) ? normalizeEgyptianPhone(rawPhone) : null;

    if (!recognized && !providedPhone) {
      return NextResponse.json(
        {
          valid: false,
          reason: "phone_required",
          message: "يرجى إدخال رقم الموبايل المرتبط بالكوبون للتحقق من صلاحيته.",
        },
        { status: 400 }
      );
    }

    const adminClient = getAdminClient();
    const { data: coupon, error: couponErr } = await adminClient
      .from("coupons")
      .select("id, code, customer_id, kind, discount_type, discount_value, status, expires_at")
      .eq("code", code)
      .maybeSingle();

    if (couponErr || !coupon) {
      return NextResponse.json(
        {
          valid: false,
          reason: "not_eligible",
          message: "الكوبون غير صالح أو غير مرتبط برقم الموبايل المدخل.",
        },
        { status: 404 }
      );
    }

    // Verify ownership strictly server-side
    let matchesOwner = false;
    if (recognized && recognized.customerId === coupon.customer_id) {
      matchesOwner = true;
    } else if (providedPhone) {
      const { data: owner } = await adminClient
        .from("customers")
        .select("id, phone")
        .eq("id", coupon.customer_id)
        .maybeSingle();
      if (owner && owner.phone === providedPhone) {
        matchesOwner = true;
      }
    }

    if (!matchesOwner) {
      return NextResponse.json(
        {
          valid: false,
          reason: "not_eligible",
          message: "الكوبون غير صالح أو غير مرتبط برقم الموبايل المدخل.",
        },
        { status: 404 }
      );
    }

    if (coupon.status === "redeemed") {
      return NextResponse.json({
        valid: false,
        reason: "already_redeemed",
        message: "تم استخدام هذا الكوبون من قبل.",
      });
    }
    if (coupon.status === "reserved") {
      return NextResponse.json({
        valid: false,
        reason: "already_reserved",
        message: "هذا الكوبون محجوز حالياً لطلب آخر قيد التنفيذ.",
      });
    }
    if (coupon.status === "revoked") {
      return NextResponse.json({
        valid: false,
        reason: "revoked",
        message: "هذا الكوبون لم يعد متاحاً.",
      });
    }
    if (coupon.status === "expired" || new Date(coupon.expires_at).getTime() <= Date.now()) {
      return NextResponse.json({
        valid: false,
        reason: "expired",
        message: "انتهت صلاحية هذا الكوبون.",
      });
    }

    // Calculate authoritative DB-based cart base subtotal, auto discount, & exact coupon discount
    const { data: autoDiscountsData } = await adminClient
      .from("discounts" as never)
      .select("*")
      .eq("is_active", true);

    const autoDiscounts = ((autoDiscountsData || []) as unknown as CatalogDiscount[]).filter(
      (d) => !d.requires_coupon
    );

    let baseSubtotal = 0;
    let autoDiscountTotal = 0;
    let percentageCouponTotal = 0;
    let pricedItemCount = 0;

    for (const item of items) {
      const qty = Number(item.quantity);
      const rawProductId = typeof item.productId === "string" ? item.productId.trim() : "";
      const rawVariantId = typeof item.variantId === "string" ? item.variantId.trim() : "";
      const rawVariantKey = typeof item.variantKey === "string" ? item.variantKey.trim() : "";

      if (!Number.isInteger(qty) || qty <= 0 || qty > 99) {
        return NextResponse.json(
          { valid: false, reason: "invalid_cart_item", message: "كمية أحد المنتجات في السلة غير صالحة." },
          { status: 400 }
        );
      }

      if (!rawProductId) {
        return NextResponse.json(
          { valid: false, reason: "invalid_cart_item", message: "بيانات أحد المنتجات في السلة غير مكتملة." },
          { status: 400 }
        );
      }

      // Safe separated UUID vs slug lookup (never interpolate into PostgREST .or())
      let product: { id: string; category_id: string } | null = null;
      if (isStrictUuid(rawProductId)) {
        const { data } = await adminClient
          .from("products")
          .select("id, category_id")
          .eq("id", rawProductId)
          .eq("is_published", true)
          .eq("is_active", true)
          .maybeSingle();
        product = data;
      } else if (isSafeSlug(rawProductId)) {
        const { data } = await adminClient
          .from("products")
          .select("id, category_id")
          .eq("slug", rawProductId)
          .eq("is_published", true)
          .eq("is_active", true)
          .maybeSingle();
        product = data;
      } else {
        return NextResponse.json(
          { valid: false, reason: "invalid_cart_item", message: "معرّف أحد المنتجات في السلة غير صالح." },
          { status: 400 }
        );
      }

      if (!product) {
        return NextResponse.json(
          {
            valid: false,
            reason: "unavailable_product",
            message: "أحد المنتجات في السلة غير متاح حالياً. يرجى تحديث السلة.",
          },
          { status: 400 }
        );
      }

      // Safe variant lookup supporting variantId (preferred if UUID) or variantKey, bound to product.id
      let variant: { id: string; price: number } | null = null;
      if (rawVariantId && isStrictUuid(rawVariantId)) {
        const { data } = await adminClient
          .from("product_variants")
          .select("id, price")
          .eq("id", rawVariantId)
          .eq("product_id", product.id)
          .eq("is_available", true)
          .maybeSingle();
        variant = data;
      }
      if (!variant && rawVariantKey) {
        const { data } = await adminClient
          .from("product_variants")
          .select("id, price")
          .eq("product_id", product.id)
          .eq("variant_key", rawVariantKey)
          .eq("is_available", true)
          .maybeSingle();
        variant = data;
      }

      if (!variant) {
        return NextResponse.json(
          {
            valid: false,
            reason: "unavailable_variant",
            message: "أحد الأوزان أو الأحجام في السلة غير متاح حالياً. يرجى تحديث السلة.",
          },
          { status: 400 }
        );
      }

      const origPrice = Number(variant.price);
      if (!Number.isFinite(origPrice) || origPrice < 0) continue;

      const bestAuto = resolveBestDiscount(autoDiscounts, {
        productId: product.id,
        variantId: variant.id,
        categoryId: product.category_id,
      });
      const pricing = calculateVariantPricing(origPrice, bestAuto);

      // Identical per-unit rounding to create_order_v1 (0.00 EGP drift)
      if (coupon.discount_type === "percentage") {
        const unitCouponDisc = Math.min(
          origPrice,
          roundMoney((origPrice * Number(coupon.discount_value)) / 100)
        );
        percentageCouponTotal = roundMoney(percentageCouponTotal + unitCouponDisc * qty);
      }

      baseSubtotal = roundMoney(baseSubtotal + origPrice * qty);
      autoDiscountTotal = roundMoney(autoDiscountTotal + pricing.discountAmount * qty);
      pricedItemCount++;
    }

    if (pricedItemCount === 0 || baseSubtotal <= 0) {
      return NextResponse.json(
        {
          valid: false,
          reason: "unpriceable_cart",
          message: "تعذّر احتساب أسعار منتجات السلة. يرجى مراجعة السلة والمحاولة مجدداً.",
        },
        { status: 400 }
      );
    }

    const couponDiscountTotal =
      coupon.discount_type === "percentage"
        ? percentageCouponTotal
        : roundMoney(Math.min(baseSubtotal, Math.max(0, Number(coupon.discount_value))));

    if (couponDiscountTotal <= autoDiscountTotal) {
      return NextResponse.json({
        valid: true,
        applied: false,
        reason: "automatic_discount_better",
        code: coupon.code,
        discountType: coupon.discount_type,
        discountValue: Number(coupon.discount_value),
        couponDiscountAmount: 0,
        automaticDiscountAmount: autoDiscountTotal,
        message:
          "العرض التلقائي الحالي على المنتجات أفضل من خصم الكوبون، لذلك تم الإبقاء على العرض الأفضل دون استهلاك كوبونك.",
      });
    }

    return NextResponse.json({
      valid: true,
      applied: true,
      reason: "applied",
      code: coupon.code,
      discountType: coupon.discount_type,
      discountValue: Number(coupon.discount_value),
      couponDiscountAmount: couponDiscountTotal,
      automaticDiscountAmount: autoDiscountTotal,
      expiresAt: coupon.expires_at,
      message: `تم تطبيق خصم ${Number(coupon.discount_value)}% بنجاح على طلبك.`,
    });
  } catch (err) {
    console.error("Coupon validation error:", err);
    return NextResponse.json(
      { valid: false, reason: "server_error", message: "تعذّر التحقق من الكوبون حالياً." },
      { status: 500 }
    );
  }
}
