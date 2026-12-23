"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/lib/context/CartContext";
import { useCustomer } from "@/components/growth/CustomerProvider";
import { CartCouponBox } from "@/components/growth/CartCouponBox";
import { CartItemImage } from "@/components/cart/CartItemImage";
import {
  GRIND_OPTIONS,
  GrindKey,
  formatPrice,
  formatTotalWeight,
} from "@/lib/data/products";
import {
  type TemperatureOption,
  isCoffeeProductType,
  isDrinkProductType,
} from "@/types/commerce";
import { ContinueExploring } from "@/components/shared/ContinueExploring";

export default function CartPage() {
  const router = useRouter();
  const {
    items,
    catalogProducts,
    totalCount,
    totalWeightGrams,
    originalSubtotal,
    discountTotal,
    subtotal,
    isHydrated,
    updateQuantity,
    updateItemConfig,
    removeItem,
    clearCart,
  } = useCart();
  const { appliedCoupon } = useCustomer();
  const [navigatingCheckout, setNavigatingCheckout] = useState(false);

  const activeCouponDisc =
    appliedCoupon && appliedCoupon.couponDiscountAmount > 0
      ? appliedCoupon.couponDiscountAmount
      : 0;
  const effectiveDiscountTotal = activeCouponDisc > 0 ? activeCouponDisc : discountTotal;
  const effectiveSubtotal =
    activeCouponDisc > 0
      ? Math.max(0, Math.round((originalSubtotal - activeCouponDisc) * 100) / 100)
      : subtotal;

  const handleCheckout = () => {
    if (navigatingCheckout || items.length === 0) return;
    setNavigatingCheckout(true);
    router.push("/checkout");
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0] pb-24" dir="rtl">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 pb-5 border-b border-[#D8C1A7]">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#2D1D13] tracking-tight">
              عربة التسوق
            </h1>
            <p className="text-xs sm:text-sm text-[#594536]">
              راجع أصناف القهوة والمشروبات المختارة قبل إتمام الطلب.
            </p>
          </div>
          {isHydrated && items.length > 0 && (
            <span className="self-start sm:self-auto px-4 py-1.5 rounded-full text-xs font-bold bg-[#F5E8DA] text-[#765333] border border-[#D8C1A7]">
              {totalCount} {totalCount === 1 ? "منتج" : "منتجات"}
              {totalWeightGrams > 0 ? ` • ${formatTotalWeight(totalWeightGrams)}` : ""}
            </span>
          )}
        </div>

        {/* Loading State (distinct from empty cart!) */}
        {!isHydrated ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" aria-busy="true">
            <div className="lg:col-span-8 space-y-4">
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="p-5 rounded-2xl bg-white border border-[#D8C1A7]/70 animate-pulse flex gap-4"
                >
                  <div className="w-24 h-24 rounded-xl bg-[#F5E8DA] shrink-0" />
                  <div className="flex-1 space-y-3 py-1">
                    <div className="h-4 bg-[#F5E8DA] rounded w-2/3" />
                    <div className="h-3 bg-[#F5E8DA]/80 rounded w-1/3" />
                    <div className="h-9 bg-[#F5E8DA]/60 rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>
            <div className="lg:col-span-4">
              <div className="p-6 rounded-2xl bg-white border border-[#D8C1A7]/70 animate-pulse space-y-4">
                <div className="h-5 bg-[#F5E8DA] rounded w-1/2" />
                <div className="h-24 bg-[#F5E8DA]/70 rounded" />
                <div className="h-12 bg-[#F5E8DA] rounded-xl" />
              </div>
            </div>
          </div>
        ) : items.length === 0 ? (
          /* Polished Empty State */
          <div className="bg-white rounded-3xl border border-[#D8C1A7] p-10 sm:p-14 text-center max-w-lg mx-auto space-y-5">
            <div className="w-20 h-20 rounded-full bg-[#F5E8DA] border border-[#D8C1A7] text-[#765333] flex items-center justify-center mx-auto">
              <svg className="w-9 h-9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 01-8 0" />
              </svg>
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xl font-extrabold text-[#2D1D13]">عربة التسوق فارغة</h2>
              <p className="text-sm text-[#594536] leading-relaxed">
                تصفح توليفات البن المحمص طازجاً أو قائمة المشروبات وأضف ما تفضل إلى عربتك.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
              <Link
                href="/shop"
                className="px-6 py-3 rounded-xl bg-[#2D1D13] hover:bg-[#765333] text-[#FAF6F0] text-sm font-bold transition-colors"
              >
                تصفح المتجر
              </Link>
              <Link
                href="/drinks"
                className="px-6 py-3 rounded-xl bg-[#FAF6F0] hover:bg-[#F5E8DA] border border-[#D8C1A7] text-[#2D1D13] text-sm font-bold transition-colors"
              >
                قائمة المشروبات
              </Link>
            </div>
          </div>
        ) : (
          /* Cart Items + Summary Grid */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 space-y-4">
              <div className="space-y-3.5">
                {items.map((item) => {
                  const liveProd = catalogProducts.find(
                    (p) => p.id === item.productId || p.slug === item.productSlug
                  );
                  const isCoffee = isCoffeeProductType(item.productType);
                  const isDrink = isDrinkProductType(item.productType);
                  const safeImg = item.productImage?.trim() || "/brand/logo-light.png";

                  return (
                    <article
                      key={item.key}
                      className="p-4 sm:p-5 rounded-2xl bg-white border border-[#D8C1A7]/85 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="flex items-start gap-4 min-w-0">
                          <Link
                            href={`/shop/${item.productSlug}`}
                            className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden bg-[#F5E8DA]/60 border border-[#D8C1A7]/60 shrink-0"
                          >
                            <CartItemImage
                              src={safeImg}
                              alt={item.productNameAr}
                              sizes="96px"
                            />
                          </Link>

                          <div className="space-y-1.5 min-w-0">
                            <Link
                              href={`/shop/${item.productSlug}`}
                              className="text-base font-extrabold text-[#2D1D13] hover:text-[#765333] leading-snug block"
                            >
                              {item.productNameAr}
                            </Link>
                            <div className="flex items-center gap-2 flex-wrap text-xs sm:text-sm">
                              <span className="font-bold text-[#765333]">
                                {formatPrice(item.unitPrice)}
                              </span>
                              {item.discountAmountPerUnit > 0 && (
                                <>
                                  <span className="line-through text-[#594536]/55 text-xs">
                                    {formatPrice(item.originalUnitPrice + item.addonsUnitTotal)}
                                  </span>
                                  {item.discountLabel && (
                                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold">
                                      {item.discountLabel}
                                    </span>
                                  )}
                                </>
                              )}
                            </div>
                            {item.addons.length > 0 && (
                              <p className="text-xs text-[#594536]">
                                إضافات: {item.addons.map((a) => a.name_ar).join("، ")}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:flex-col sm:items-end gap-3 shrink-0">
                          <span className="text-base sm:text-lg font-black text-[#2D1D13]">
                            {formatPrice(item.lineTotal)}
                          </span>

                          <div className="flex items-center gap-2.5">
                            <div className="inline-flex items-center rounded-xl border border-[#D8C1A7] bg-[#FAF6F0] overflow-hidden">
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.key, -1)}
                                aria-label={item.quantity === 1 ? `حذف ${item.productNameAr}` : `تقليل كمية ${item.productNameAr}`}
                                className="w-9 h-9 font-bold text-[#2D1D13] hover:bg-[#F5E8DA] transition-colors cursor-pointer"
                              >
                                −
                              </button>
                              <span className="w-9 text-center text-sm font-extrabold text-[#2D1D13] tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                disabled={item.quantity >= 99}
                                onClick={() => updateQuantity(item.key, 1)}
                                aria-label={`زيادة كمية ${item.productNameAr}`}
                                className="w-9 h-9 font-bold text-[#2D1D13] hover:bg-[#F5E8DA] disabled:opacity-40 transition-colors cursor-pointer"
                              >
                                +
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => removeItem(item.key)}
                              data-testid={`remove-${item.key}`}
                              aria-label={`حذف ${item.productNameAr}`}
                              className="px-3 py-2 rounded-xl text-red-700 hover:bg-red-50 text-xs font-bold transition-colors cursor-pointer"
                            >
                              حذف
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Variant / Grind / Temperature */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3.5 border-t border-[#F5E8DA]">
                        {liveProd && liveProd.variants.length > 0 && (
                          <div>
                            <label className="block text-xs font-semibold text-[#594536] mb-1">
                              {isDrink ? "الحجم" : "وزن العبوة"}
                            </label>
                            <select
                              value={item.variantId}
                              onChange={(e) => {
                                const nextVar = liveProd.variants.find((v) => v.id === e.target.value);
                                if (nextVar) updateItemConfig(item.key, { variant: nextVar });
                              }}
                              className="w-full px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#D8C1A7] text-xs font-semibold text-[#2D1D13] cursor-pointer"
                            >
                              {liveProd.variants.map((v) => (
                                <option key={v.id} value={v.id}>
                                  {v.label_ar}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        {isCoffee && item.grind && (
                          <div>
                            <label className="block text-xs font-semibold text-[#594536] mb-1">
                              درجة الطحن
                            </label>
                            <select
                              value={item.grind}
                              onChange={(e) =>
                                updateItemConfig(item.key, { grind: e.target.value as GrindKey })
                              }
                              className="w-full px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#D8C1A7] text-xs font-semibold text-[#2D1D13] cursor-pointer"
                            >
                              {GRIND_OPTIONS.map((opt) => (
                                <option key={opt.key} value={opt.key}>
                                  {opt.labelAr}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        {isDrink && liveProd && liveProd.temperature_options.length > 0 && (
                          <div>
                            <label className="block text-xs font-semibold text-[#594536] mb-1">
                              طريقة التقديم
                            </label>
                            <select
                              value={item.temperature || liveProd.temperature_options[0]}
                              onChange={(e) =>
                                updateItemConfig(item.key, {
                                  temperature: e.target.value as TemperatureOption,
                                })
                              }
                              className="w-full px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#D8C1A7] text-xs font-semibold text-[#2D1D13] cursor-pointer"
                            >
                              {liveProd.temperature_options.map((t) => (
                                <option key={t} value={t}>
                                  {t === "hot" ? "ساخن (Hot)" : "مثلج (Iced)"}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-3 pt-2">
                <Link
                  href="/shop"
                  className="px-5 py-2.5 rounded-xl border border-[#D8C1A7] bg-white hover:bg-[#F5E8DA] text-[#2D1D13] text-xs sm:text-sm font-bold transition-colors"
                >
                  ← مواصلة التسوق
                </Link>
                <button
                  type="button"
                  onClick={clearCart}
                  className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                >
                  تفريغ العربة
                </button>
              </div>
            </div>

            {/* Order Summary Card */}
            <aside className="lg:col-span-4">
              <div className="bg-white rounded-2xl border border-[#D8C1A7] p-5 sm:p-6 space-y-5 lg:sticky lg:top-24">
                <h2 className="text-lg font-extrabold text-[#2D1D13] pb-3 border-b border-[#F5E8DA]">
                  ملخص الطلب
                </h2>

                <div className="space-y-2.5 text-sm">
                  {effectiveDiscountTotal > 0 && (
                    <>
                      <div className="flex justify-between text-[#594536]">
                        <span>المجموع قبل الخصم</span>
                        <span className="line-through">{formatPrice(originalSubtotal)}</span>
                      </div>
                      <div className="flex justify-between text-emerald-700 font-bold">
                        <span>
                          {activeCouponDisc > 0 && appliedCoupon
                            ? `خصم الكوبون (${appliedCoupon.code})`
                            : "خصم تلقائي مطبّق"}
                        </span>
                        <span>-{formatPrice(effectiveDiscountTotal)}</span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between text-[#594536]">
                    <span>رسوم التوصيل</span>
                    <span className="font-semibold text-[#765333]">تُحدَّد من الفرع</span>
                  </div>
                  <div className="flex justify-between items-center pt-3 border-t border-[#F5E8DA] text-[#2D1D13]">
                    <span className="font-extrabold">الإجمالي الفرعي</span>
                    <span
                      data-testid="cart-page-subtotal"
                      className="text-xl font-black text-[#2D1D13]"
                    >
                      {formatPrice(effectiveSubtotal)}
                    </span>
                  </div>
                </div>

                <CartCouponBox />

                <button
                  type="button"
                  disabled={navigatingCheckout}
                  onClick={handleCheckout}
                  data-testid="cart-page-checkout-btn"
                  className="w-full py-3.5 px-6 rounded-xl bg-[#2D1D13] hover:bg-[#765333] disabled:opacity-60 text-[#FAF6F0] font-extrabold text-sm text-center transition-colors cursor-pointer"
                >
                  {navigatingCheckout
                    ? "جاري الانتقال لإتمام الطلب..."
                    : `متابعة إتمام الطلب • ${formatPrice(effectiveSubtotal)}`}
                </button>
              </div>
            </aside>
          </div>
        )}
      </div>

      <ContinueExploring
        preset="delivery"
        title="واصل استكشاف خياراتك"
        subtitle="تعرف على آلية توصيل القهوة بالسادات أو استكشف قائمة المشروبات المميزة."
      />
    </div>
  );
}
