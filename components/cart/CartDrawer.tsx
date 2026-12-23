"use client";

import React, { useEffect, useRef, useState } from "react";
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

export function CartDrawer() {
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
    isDrawerOpen,
    closeDrawer,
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

  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isDrawerOpen) {
      setNavigatingCheckout(false);
    }
  }, [isDrawerOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isDrawerOpen) {
        closeDrawer();
      }
    };

    if (isDrawerOpen) {
      document.body.style.overflow = "hidden";
      document.addEventListener("keydown", handleKeyDown);
      const t = window.setTimeout(() => closeBtnRef.current?.focus(), 60);
      return () => {
        window.clearTimeout(t);
        document.body.style.overflow = "";
        document.removeEventListener("keydown", handleKeyDown);
      };
    }

    document.body.style.overflow = "";
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isDrawerOpen, closeDrawer]);

  const handleCheckoutClick = () => {
    if (navigatingCheckout || items.length === 0) return;
    setNavigatingCheckout(true);
    closeDrawer();
    router.push("/checkout");
  };

  return (
    <>
      {/* Backdrop Overlay */}
      <div
        className={`fixed inset-0 z-50 bg-[#2D1D13]/55 backdrop-blur-[2px] transition-opacity duration-250 ${
          isDrawerOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        aria-hidden="true"
        onClick={closeDrawer}
      />

      {/* Side Drawer (Desktop: 460px, Mobile: Full 100dvh Sheet) */}
      <aside
        role="dialog"
        aria-modal={isDrawerOpen ? "true" : undefined}
        aria-hidden={!isDrawerOpen}
        aria-label="سلة المشتريات"
        data-testid="cart-drawer"
        data-open={isDrawerOpen ? "true" : "false"}
        dir="rtl"
        className={`fixed inset-y-0 left-0 z-50 h-[100dvh] w-full sm:max-w-[460px] bg-[#FAF6F0] text-[#2D1D13] sm:border-r border-[#D8C1A7] shadow-2xl flex flex-col transition-all duration-300 ease-out ${
          isDrawerOpen
            ? "translate-x-0 visible pointer-events-auto"
            : "-translate-x-full invisible pointer-events-none"
        }`}
      >
        {/* Header */}
        <header className="shrink-0 flex items-center justify-between gap-3 px-5 py-4 bg-white border-b border-[#D8C1A7]/80">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#F5E8DA] text-[#765333] flex items-center justify-center shrink-0">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 01-8 0" />
              </svg>
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-[#2D1D13] leading-tight">
                عربة التسوق
              </h2>
              <p className="text-xs text-[#594536] mt-0.5 truncate">
                {!isHydrated
                  ? "جاري التحميل..."
                  : totalCount > 0
                  ? `${totalCount} ${totalCount === 1 ? "منتج" : "منتجات"}${
                      totalWeightGrams > 0 ? ` • ${formatTotalWeight(totalWeightGrams)}` : ""
                    }`
                  : "العربة فارغة"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isHydrated && items.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                data-testid="drawer-clear-cart-btn"
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#594536] hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
              >
                تفريغ
              </button>
            )}
            <button
              ref={closeBtnRef}
              type="button"
              onClick={closeDrawer}
              data-testid="close-cart-btn"
              aria-label="إغلاق عربة التسوق"
              className="w-10 h-10 rounded-xl flex items-center justify-center bg-[#F5E8DA]/80 hover:bg-[#D8C1A7] text-[#2D1D13] transition-colors cursor-pointer"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        </header>

        {/* Scrollable Body (Items + Coupon Box so Footer stays sleek and never crushes items) */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-5 py-4 space-y-3.5">
          {!isHydrated ? (
            <div className="space-y-3" aria-busy="true">
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="p-4 rounded-2xl bg-white border border-[#D8C1A7]/70 animate-pulse flex gap-3.5"
                >
                  <div className="w-20 h-20 rounded-xl bg-[#F5E8DA] shrink-0" />
                  <div className="flex-1 space-y-2.5 py-1">
                    <div className="h-4 bg-[#F5E8DA] rounded w-3/4" />
                    <div className="h-3 bg-[#F5E8DA]/80 rounded w-1/2" />
                    <div className="h-8 bg-[#F5E8DA]/60 rounded w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="h-full min-h-[340px] flex flex-col items-center justify-center text-center px-4 py-10 space-y-5">
              <div className="w-20 h-20 rounded-full bg-[#F5E8DA] border border-[#D8C1A7] text-[#765333] flex items-center justify-center">
                <svg className="w-9 h-9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                  <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <path d="M16 10a4 4 0 01-8 0" />
                </svg>
              </div>
              <div className="space-y-1.5 max-w-[260px]">
                <p className="text-base font-extrabold text-[#2D1D13]">عربة التسوق فارغة حالياً</p>
                <p className="text-xs sm:text-sm text-[#594536] leading-relaxed">
                  اختر توليفة البن المحمص طازجاً أو مشروبك المفضل وسنجهّزه لك فوراً.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full max-w-[260px]">
                <Link
                  href="/shop"
                  onClick={closeDrawer}
                  className="w-full py-3 px-5 rounded-xl bg-[#2D1D13] hover:bg-[#765333] text-[#FAF6F0] text-sm font-bold text-center transition-colors"
                >
                  تصفح المتجر
                </Link>
                <Link
                  href="/drinks"
                  onClick={closeDrawer}
                  className="w-full py-3 px-5 rounded-xl bg-white hover:bg-[#F5E8DA] border border-[#D8C1A7] text-[#2D1D13] text-sm font-bold text-center transition-colors"
                >
                  المشروبات
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-3">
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
                      data-testid={`cart-item-${item.key}`}
                      className="p-3.5 sm:p-4 rounded-2xl bg-white border border-[#D8C1A7]/80 space-y-3"
                    >
                      {/* Top Row: Image + Title + Unit Price + Remove */}
                      <div className="flex items-start gap-3.5">
                        <Link
                          href={`/shop/${item.productSlug}`}
                          onClick={closeDrawer}
                          className="relative w-20 h-20 rounded-xl overflow-hidden bg-[#F5E8DA]/60 border border-[#D8C1A7]/60 shrink-0"
                        >
                          <CartItemImage
                            src={safeImg}
                            alt={item.productNameAr}
                            sizes="80px"
                          />
                        </Link>

                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              href={`/shop/${item.productSlug}`}
                              onClick={closeDrawer}
                              className="text-sm font-extrabold text-[#2D1D13] hover:text-[#765333] leading-snug line-clamp-2"
                            >
                              {item.productNameAr}
                            </Link>
                            <button
                              type="button"
                              onClick={() => removeItem(item.key)}
                              data-testid={`remove-${item.key}`}
                              aria-label={`حذف ${item.productNameAr}`}
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#594536]/75 hover:text-red-700 hover:bg-red-50 transition-colors shrink-0 cursor-pointer"
                            >
                              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                                <polyline points="3 6 5 6 21 6" />
                                <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                              </svg>
                            </button>
                          </div>

                          <div className="flex items-center gap-2 flex-wrap text-xs">
                            <span className="font-bold text-[#765333]">
                              {formatPrice(item.unitPrice)}
                            </span>
                            {item.discountAmountPerUnit > 0 && (
                              <>
                                <span className="line-through text-[#594536]/55">
                                  {formatPrice(item.originalUnitPrice + item.addonsUnitTotal)}
                                </span>
                                {item.discountLabel && (
                                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold">
                                    {item.discountLabel}
                                  </span>
                                )}
                              </>
                            )}
                          </div>

                          {item.addons.length > 0 && (
                            <p className="text-[11px] text-[#594536] leading-snug">
                              إضافات: {item.addons.map((a) => a.name_ar).join("، ")}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Variant / Grind / Temperature Selectors */}
                      <div className="grid grid-cols-2 gap-2">
                        {liveProd && liveProd.variants.length > 0 ? (
                          <div>
                            <label className="block text-[11px] font-semibold text-[#594536] mb-1">
                              {isDrink ? "الحجم" : "الوزن"}
                            </label>
                            <select
                              value={item.variantId}
                              onChange={(e) => {
                                const nextVar = liveProd.variants.find((v) => v.id === e.target.value);
                                if (nextVar) updateItemConfig(item.key, { variant: nextVar });
                              }}
                              className="w-full px-2.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#D8C1A7] text-[#2D1D13] text-xs font-semibold cursor-pointer"
                            >
                              {liveProd.variants.map((v) => (
                                <option key={v.id} value={v.id}>
                                  {v.label_ar}
                                </option>
                              ))}
                            </select>
                          </div>
                        ) : (
                          <div className="px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#D8C1A7]/70 text-xs font-semibold text-[#2D1D13] self-end">
                            {item.variantLabelAr}
                          </div>
                        )}

                        {isCoffee && item.grind && (
                          <div>
                            <label className="block text-[11px] font-semibold text-[#594536] mb-1">
                              درجة الطحن
                            </label>
                            <select
                              value={item.grind}
                              onChange={(e) =>
                                updateItemConfig(item.key, { grind: e.target.value as GrindKey })
                              }
                              className="w-full px-2.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#D8C1A7] text-[#2D1D13] text-xs font-semibold cursor-pointer"
                            >
                              {GRIND_OPTIONS.map((opt) => (
                                <option key={opt.key} value={opt.key}>
                                  {opt.shortLabelAr}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        {isDrink && liveProd && liveProd.temperature_options.length > 0 && (
                          <div>
                            <label className="block text-[11px] font-semibold text-[#594536] mb-1">
                              التقديم
                            </label>
                            <select
                              value={item.temperature || liveProd.temperature_options[0]}
                              onChange={(e) =>
                                updateItemConfig(item.key, {
                                  temperature: e.target.value as TemperatureOption,
                                })
                              }
                              className="w-full px-2.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#D8C1A7] text-[#2D1D13] text-xs font-semibold cursor-pointer"
                            >
                              {liveProd.temperature_options.map((t) => (
                                <option key={t} value={t}>
                                  {t === "hot" ? "ساخن" : "مثلج"}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>

                      {/* Bottom Row: Touch-friendly Quantity Stepper + Line Total */}
                      <div className="flex items-center justify-between pt-2.5 border-t border-[#F5E8DA]">
                        <div className="flex items-center gap-2">
                          <div className="inline-flex items-center rounded-xl border border-[#D8C1A7] bg-[#FAF6F0] overflow-hidden">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.key, -1)}
                              data-testid={`decrement-${item.key}`}
                              aria-label={item.quantity === 1 ? `حذف ${item.productNameAr}` : `تقليل كمية ${item.productNameAr}`}
                              className="w-9 h-9 flex items-center justify-center text-base font-bold text-[#2D1D13] hover:bg-[#F5E8DA] transition-colors cursor-pointer"
                            >
                              −
                            </button>
                            <span
                              data-testid={`qty-${item.key}`}
                              className="w-9 text-center text-sm font-extrabold text-[#2D1D13] tabular-nums"
                            >
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={item.quantity >= 99}
                              onClick={() => updateQuantity(item.key, 1)}
                              data-testid={`increment-${item.key}`}
                              aria-label={`زيادة كمية ${item.productNameAr}`}
                              className="w-9 h-9 flex items-center justify-center text-base font-bold text-[#2D1D13] hover:bg-[#F5E8DA] disabled:opacity-40 transition-colors cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                          {item.totalWeightGrams > 0 && (
                            <span className="text-[11px] font-medium text-[#594536]">
                              {formatTotalWeight(item.totalWeightGrams)}
                            </span>
                          )}
                        </div>

                        <span
                          data-testid={`line-total-${item.key}`}
                          className="text-base font-black text-[#2D1D13]"
                        >
                          {formatPrice(item.lineTotal)}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Coupon Box lives inside scrollable area so it NEVER crushes product rows */}
              <CartCouponBox compact onBeforeOpenRegister={closeDrawer} />
            </>
          )}
        </div>

        {/* Sleek Sticky Footer — Summary + Primary Checkout CTA */}
        {isHydrated && items.length > 0 && (
          <footer className="shrink-0 px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] bg-white border-t border-[#D8C1A7] space-y-3">
            <div className="space-y-1.5 text-xs sm:text-sm">
              {effectiveDiscountTotal > 0 && (
                <>
                  <div className="flex items-center justify-between text-[#594536]">
                    <span>المجموع قبل الخصم</span>
                    <span className="line-through">{formatPrice(originalSubtotal)}</span>
                  </div>
                  <div className="flex items-center justify-between text-emerald-700 font-bold">
                    <span>
                      {activeCouponDisc > 0 && appliedCoupon
                        ? `خصم الكوبون (${appliedCoupon.code})`
                        : "خصم تلقائي مطبّق"}
                    </span>
                    <span>-{formatPrice(effectiveDiscountTotal)}</span>
                  </div>
                </>
              )}
              <div className="flex items-center justify-between text-[#2D1D13] pt-0.5">
                <span className="font-bold">الإجمالي الفرعي</span>
                <span
                  data-testid="drawer-subtotal"
                  className="text-lg font-black text-[#2D1D13]"
                >
                  {formatPrice(effectiveSubtotal)}
                </span>
              </div>
              <p className="text-[11px] text-[#594536]">
                رسوم التوصيل تُحدَّد من الفرع حسب المنطقة عند تأكيد الطلب.
              </p>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                disabled={navigatingCheckout}
                onClick={handleCheckoutClick}
                data-testid="drawer-checkout-btn"
                className="w-full py-3.5 px-5 rounded-xl bg-[#2D1D13] hover:bg-[#765333] disabled:opacity-60 text-[#FAF6F0] font-extrabold text-sm text-center transition-colors cursor-pointer"
              >
                {navigatingCheckout
                  ? "جاري الانتقال لإتمام الطلب..."
                  : `متابعة إتمام الطلب • ${formatPrice(effectiveSubtotal)}`}
              </button>

              <Link
                href="/cart"
                onClick={closeDrawer}
                data-testid="drawer-view-cart-btn"
                className="w-full py-2.5 px-4 rounded-xl bg-[#FAF6F0] hover:bg-[#F5E8DA] border border-[#D8C1A7] text-[#2D1D13] text-center text-xs font-bold block transition-colors"
              >
                عرض صفحة العربة الكاملة
              </Link>
            </div>
          </footer>
        )}
      </aside>
    </>
  );
}
