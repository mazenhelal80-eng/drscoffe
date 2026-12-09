"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/lib/context/CartContext";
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
  const {
    items,
    catalogProducts,
    totalCount,
    totalWeightGrams,
    originalSubtotal,
    discountTotal,
    subtotal,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    updateItemConfig,
    removeItem,
    clearCart,
  } = useCart();

  const drawerRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isDrawerOpen) {
        closeDrawer();
      }
    };

    if (isDrawerOpen) {
      document.body.style.overflow = "hidden";
      document.addEventListener("keydown", handleKeyDown);
      setTimeout(() => {
        closeBtnRef.current?.focus();
      }, 50);
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isDrawerOpen, closeDrawer]);

  return (
    <>
      <div
        className={`fixed inset-0 z-50 bg-black/60 backdrop-blur-xs transition-opacity duration-300 ${
          isDrawerOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        aria-hidden="true"
        onClick={closeDrawer}
      />

      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="سلة المشتريات"
        data-testid="cart-drawer"
        className={`fixed top-0 bottom-0 left-0 z-50 w-full max-w-[440px] bg-surface-base text-text-primary border-r border-border-default shadow-2xl flex flex-col justify-between transition-transform duration-300 ease-in-out ${
          isDrawerOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border-subtle bg-surface-raised">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-palette-coffee-brown/10 text-palette-coffee-brown flex items-center justify-center">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 01-8 0" />
              </svg>
            </div>
            <div>
              <h2 className="text-base font-bold text-palette-dark-espresso">
                عربة التسوق
              </h2>
              <span className="text-[11px] text-palette-roasted-brown font-medium">
                {totalCount > 0
                  ? `${totalCount} عنصر${totalWeightGrams > 0 ? ` • ${formatTotalWeight(totalWeightGrams)}` : ""}`
                  : "العربة فارغة"}
              </span>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={closeDrawer}
            data-testid="close-cart-btn"
            className="flex items-center justify-center w-8 h-8 rounded-lg text-palette-roasted-brown hover:text-palette-dark-espresso bg-black/5 hover:bg-black/10 transition-colors cursor-pointer"
            aria-label="إغلاق عربة التسوق"
          >
            ×
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-3">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
              <div className="w-16 h-16 rounded-full bg-palette-warm-cream text-palette-coffee-brown flex items-center justify-center">
                <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
                  <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <path d="M16 10a4 4 0 01-8 0" />
                </svg>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-palette-dark-espresso">عربة التسوق فارغة</p>
                <p className="text-xs text-palette-roasted-brown max-w-[240px]">
                  أضف أصناف القهوة أو المشروبات المفضلة لديك في عربة واحدة.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href="/shop"
                  onClick={closeDrawer}
                  className="px-4 py-2 rounded-xl bg-palette-coffee-brown text-palette-soft-cream text-xs font-bold"
                >
                  المتجر
                </Link>
                <Link
                  href="/drinks"
                  onClick={closeDrawer}
                  className="px-4 py-2 rounded-xl border border-border-default bg-surface-raised text-palette-dark-espresso text-xs font-bold"
                >
                  المشروبات
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => {
                const liveProd = catalogProducts.find(
                  (p) => p.id === item.productId || p.slug === item.productSlug
                );
                const isCoffee = isCoffeeProductType(item.productType);
                const isDrink = isDrinkProductType(item.productType);

                return (
                  <div
                    key={item.key}
                    data-testid={`cart-item-${item.key}`}
                    className="p-3.5 rounded-2xl bg-surface-raised border border-border-default/80 shadow-2xs space-y-2.5"
                  >
                    <div className="flex items-start gap-3">
                      <Link
                        href={`/shop/${item.productSlug}`}
                        onClick={closeDrawer}
                        className="relative w-16 h-16 rounded-xl overflow-hidden bg-palette-warm-cream/40 shrink-0 border border-border-subtle"
                      >
                        <Image
                          src={item.productImage}
                          alt={item.productNameAr}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      </Link>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/shop/${item.productSlug}`}
                            onClick={closeDrawer}
                            className="text-xs sm:text-sm font-bold text-palette-dark-espresso hover:text-palette-coffee-brown leading-snug"
                          >
                            {item.productNameAr}
                          </Link>

                          <button
                            type="button"
                            onClick={() => removeItem(item.key)}
                            data-testid={`remove-${item.key}`}
                            className="p-1 rounded-lg text-palette-roasted-brown/70 hover:text-red-700 hover:bg-red-50 transition-colors shrink-0 cursor-pointer"
                            aria-label={`حذف ${item.productNameAr}`}
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                            </svg>
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap mt-0.5 text-[11px]">
                          <span className="font-bold text-palette-coffee-brown">
                            {formatPrice(item.unitPrice)}
                          </span>
                          {item.discountAmountPerUnit > 0 && (
                            <>
                              <span className="line-through text-palette-roasted-brown/60">
                                {formatPrice(item.originalUnitPrice + item.addonsUnitTotal)}
                              </span>
                              {item.discountLabel && (
                                <span className="px-1.5 py-0.2 rounded bg-red-100 text-red-700 text-[10px] font-bold">
                                  {item.discountLabel}
                                </span>
                              )}
                            </>
                          )}
                        </div>

                        {/* Extras snapshot for drinks */}
                        {item.addons.length > 0 && (
                          <p className="text-[10px] text-palette-roasted-brown mt-1">
                            إضافات: {item.addons.map((a) => a.name_ar).join("، ")}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Editable Variant & Grind/Temp */}
                    <div className="grid grid-cols-2 gap-2">
                      {liveProd && liveProd.variants.length > 0 ? (
                        <div>
                          <label className="block text-[10px] font-semibold text-palette-roasted-brown mb-0.5">
                            {isDrink ? "الحجم" : "الوزن"}
                          </label>
                          <select
                            value={item.variantId}
                            onChange={(e) => {
                              const nextVar = liveProd.variants.find((v) => v.id === e.target.value);
                              if (nextVar) updateItemConfig(item.key, { variant: nextVar });
                            }}
                            className="w-full px-2 py-1.5 rounded-lg bg-surface-base border border-border-default text-palette-dark-espresso text-[11px] font-semibold cursor-pointer"
                          >
                            {liveProd.variants.map((v) => (
                              <option key={v.id} value={v.id}>
                                {v.label_ar}
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <div className="px-2 py-1.5 rounded-lg bg-surface-base border border-border-subtle text-[11px] font-semibold">
                          {item.variantLabelAr}
                        </div>
                      )}

                      {isCoffee && item.grind && (
                        <div>
                          <label className="block text-[10px] font-semibold text-palette-roasted-brown mb-0.5">
                            الطحن
                          </label>
                          <select
                            value={item.grind}
                            onChange={(e) =>
                              updateItemConfig(item.key, { grind: e.target.value as GrindKey })
                            }
                            className="w-full px-2 py-1.5 rounded-lg bg-surface-base border border-border-default text-palette-dark-espresso text-[11px] font-semibold cursor-pointer"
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
                          <label className="block text-[10px] font-semibold text-palette-roasted-brown mb-0.5">
                            التقديم
                          </label>
                          <select
                            value={item.temperature || liveProd.temperature_options[0]}
                            onChange={(e) =>
                              updateItemConfig(item.key, {
                                temperature: e.target.value as TemperatureOption,
                              })
                            }
                            className="w-full px-2 py-1.5 rounded-lg bg-surface-base border border-border-default text-palette-dark-espresso text-[11px] font-semibold cursor-pointer"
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

                    {/* Quantity Stepper & Line Total */}
                    <div className="flex items-center justify-between pt-2 border-t border-border-subtle/70">
                      <div className="flex items-center gap-2">
                        <div className="inline-flex items-center rounded-lg border border-border-default bg-surface-base overflow-hidden">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.key, -1)}
                            data-testid={`decrement-${item.key}`}
                            className="w-7 h-7 flex items-center justify-center font-bold hover:bg-palette-warm-cream cursor-pointer"
                          >
                            -
                          </button>
                          <span data-testid={`qty-${item.key}`} className="w-8 text-center text-xs font-bold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.key, 1)}
                            data-testid={`increment-${item.key}`}
                            className="w-7 h-7 flex items-center justify-center font-bold hover:bg-palette-warm-cream cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                        {item.totalWeightGrams > 0 && (
                          <span className="text-[10px] text-palette-roasted-brown">
                            ({formatTotalWeight(item.totalWeightGrams)})
                          </span>
                        )}
                      </div>

                      <span data-testid={`line-total-${item.key}`} className="text-sm font-black text-palette-coffee-brown">
                        {formatPrice(item.lineTotal)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="p-5 border-t border-border-subtle bg-surface-raised space-y-3">
            <div className="space-y-1.5 text-xs">
              {discountTotal > 0 && (
                <>
                  <div className="flex items-center justify-between text-palette-roasted-brown">
                    <span>المجموع قبل الخصم:</span>
                    <span className="line-through">{formatPrice(originalSubtotal)}</span>
                  </div>
                  <div className="flex items-center justify-between text-emerald-700 font-bold">
                    <span>إجمالي التوفير (الخصومات):</span>
                    <span>-{formatPrice(discountTotal)}</span>
                  </div>
                </>
              )}
              <div className="flex items-center justify-between text-palette-dark-espresso font-bold text-sm">
                <span>المجموع الفرعي ({totalCount} عنصر):</span>
                <span data-testid="drawer-subtotal" className="text-palette-coffee-brown font-black">
                  {formatPrice(subtotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-palette-roasted-brown">
                <span>التوصيل:</span>
                <span className="font-medium text-palette-coffee-brown">يُحدَّد من الفرع حسب المنطقة</span>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <Link
                href="/checkout"
                onClick={closeDrawer}
                data-testid="drawer-checkout-btn"
                className="w-full py-3 px-4 rounded-xl bg-palette-coffee-brown hover:bg-palette-warm-caramel text-palette-soft-cream font-bold text-sm text-center shadow-warm-xs transition-all block"
              >
                متابعة إتمام الطلب ({formatPrice(subtotal)})
              </Link>

              <div className="flex items-center gap-2">
                <Link
                  href="/cart"
                  onClick={closeDrawer}
                  data-testid="drawer-view-cart-btn"
                  className="flex-1 py-2 px-3 rounded-lg border border-border-default hover:bg-surface-base text-palette-roasted-brown text-center text-xs font-semibold"
                >
                  عرض العربة الكاملة
                </Link>
                <button
                  type="button"
                  onClick={clearCart}
                  data-testid="drawer-clear-cart-btn"
                  className="py-2 px-3 rounded-lg text-red-700/80 hover:text-red-700 text-xs font-medium cursor-pointer"
                >
                  تفريغ
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
