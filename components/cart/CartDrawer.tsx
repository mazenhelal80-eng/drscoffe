"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/lib/context/CartContext";
import { formatPrice, WEIGHT_OPTIONS } from "@/lib/data/products";

export function CartDrawer() {
  const {
    items,
    totalCount,
    subtotal,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  const drawerRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  // Close on Escape & trap scroll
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

  const getWeightLabel = (key: string) => {
    const found = WEIGHT_OPTIONS.find((w) => w.key === key);
    return found ? found.label : key;
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-50 bg-black/60 backdrop-blur-xs transition-opacity duration-300 ${
          isDrawerOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        aria-hidden="true"
        onClick={closeDrawer}
      />

      {/* Slide-out Drawer Panel */}
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="سلة المشتريات"
        data-testid="cart-drawer"
        className={`fixed top-0 bottom-0 left-0 z-50 w-full max-w-[420px] bg-surface-base text-text-primary border-r border-border-default/80 shadow-2xl flex flex-col justify-between transition-transform duration-300 ease-in-out ${
          isDrawerOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border-subtle bg-surface-raised/70">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-palette-coffee-brown/10 text-palette-coffee-brown flex items-center justify-center">
              <svg
                className="w-4 h-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 01-8 0" />
              </svg>
            </div>
            <div>
              <h2 className="text-base font-bold text-palette-dark-espresso">
                سلة المشتريات
              </h2>
              <span className="text-[11px] text-palette-latte font-medium">
                {totalCount > 0 ? `${totalCount} منتجات مختارة` : "لا توجد منتجات"}
              </span>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={closeDrawer}
            data-testid="close-cart-btn"
            className="flex items-center justify-center w-8 h-8 rounded-lg text-palette-roasted-brown hover:text-palette-dark-espresso bg-black/5 hover:bg-black/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palette-coffee-brown cursor-pointer"
            aria-label="إغلاق سلة المشتريات"
          >
            <svg
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-5 divide-y divide-border-subtle/80">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4 space-y-4">
              <div className="w-16 h-16 rounded-full bg-palette-warm-beige/50 text-palette-latte flex items-center justify-center shadow-inner">
                <svg
                  className="w-8 h-8 text-palette-coffee-brown/60"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <path d="M16 10a4 4 0 01-8 0" />
                </svg>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-palette-dark-espresso">
                  سلة المشتريات فارغة
                </h3>
                <p className="text-xs text-palette-roasted-brown/80 max-w-[240px] leading-relaxed">
                  لم تقم بإضافة أي أصناف بن مختص بعد. استكشف توليفاتنا الفاخرة واختر ما يناسب ذوقك.
                </p>
              </div>
              <Link
                href="/shop"
                onClick={closeDrawer}
                className="mt-2 inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-palette-coffee-brown text-palette-soft-cream text-xs font-semibold hover:bg-palette-dark-espresso shadow-warm-xs transition-all duration-200"
              >
                تصفح المتجر
              </Link>
            </div>
          ) : (
            <div className="space-y-4 pb-4">
              {items.map((item) => (
                <div
                  key={item.key}
                  data-testid={`cart-item-${item.key}`}
                  className="flex gap-3.5 pt-4 first:pt-0"
                >
                  {/* Thumbnail */}
                  <div className="relative w-18 h-18 rounded-xl overflow-hidden bg-palette-warm-beige/40 shrink-0 border border-border-subtle">
                    <Image
                      src={item.product.image}
                      alt={item.product.name_ar}
                      fill
                      sizes="72px"
                      className="object-cover"
                    />
                  </div>

                  {/* Details */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/shop/${item.product.id}`}
                          onClick={closeDrawer}
                          className="text-xs sm:text-sm font-bold text-palette-dark-espresso hover:text-palette-coffee-brown transition-colors truncate"
                        >
                          {item.product.name_ar}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeItem(item.productId, item.weight)}
                          data-testid={`remove-item-${item.key}`}
                          className="text-palette-latte hover:text-red-700 transition-colors p-1 -mt-1 -mr-1 cursor-pointer"
                          aria-label={`حذف ${item.product.name_ar} (${item.weight})`}
                          title="حذف الصنف"
                        >
                          <svg
                            className="w-3.5 h-3.5"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <polyline points="3 6 5 6 21 6" />
                            <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                          </svg>
                        </button>
                      </div>

                      {/* Weight pill & unit price */}
                      <div className="flex items-center gap-2 mt-1">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-palette-warm-beige text-palette-coffee-brown">
                          {getWeightLabel(item.weight)}
                        </span>
                        <span className="text-[11px] text-palette-latte">
                          {formatPrice(item.unitPrice)}
                        </span>
                      </div>
                    </div>

                    {/* Stepper & Line Total */}
                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-border-subtle/50">
                      <div
                        className="inline-flex items-center rounded-lg border border-border-default/80 bg-surface-raised overflow-hidden shadow-2xs"
                        role="group"
                        aria-label={`كمية ${item.product.name_ar}`}
                      >
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.weight, -1)}
                          data-testid={`decrement-${item.key}`}
                          className="w-7 h-7 flex items-center justify-center text-palette-dark-espresso hover:bg-palette-warm-beige/60 transition-colors cursor-pointer"
                          aria-label={`تقليل كمية ${item.product.name_ar}`}
                        >
                          -
                        </button>
                        <span
                          data-testid={`qty-${item.key}`}
                          className="w-8 text-center text-xs font-bold text-palette-dark-espresso select-none"
                        >
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.weight, 1)}
                          data-testid={`increment-${item.key}`}
                          className="w-7 h-7 flex items-center justify-center text-palette-dark-espresso hover:bg-palette-warm-beige/60 transition-colors cursor-pointer"
                          aria-label={`زيادة كمية ${item.product.name_ar}`}
                        >
                          +
                        </button>
                      </div>

                      <span
                        data-testid={`line-total-${item.key}`}
                        className="text-xs sm:text-sm font-bold text-palette-coffee-brown"
                      >
                        {formatPrice(item.lineTotal)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        {items.length > 0 && (
          <div className="p-5 border-t border-border-subtle bg-surface-raised/90 space-y-4">
            {/* Delivery fee note */}
            <div className="flex items-start gap-2 p-2.5 rounded-xl bg-palette-warm-beige/40 border border-palette-latte/20 text-[11px] text-palette-roasted-brown">
              <svg
                className="w-4 h-4 text-palette-coffee-brown shrink-0 mt-0.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12.01" y2="8" />
              </svg>
              <div>
                <p className="font-semibold text-palette-dark-espresso">
                  سيتم تأكيد رسوم التوصيل من المتجر
                </p>
                <p className="text-[10px] text-palette-latte">
                  حسب العنوان داخل مدينة السادات • الدفع عند الاستلام (COD)
                </p>
              </div>
            </div>

            {/* Subtotal row */}
            <div className="flex items-center justify-between text-sm sm:text-base">
              <span className="font-semibold text-palette-dark-espresso">
                المجموع الفرعي:
              </span>
              <span
                data-testid="drawer-subtotal"
                className="font-bold text-lg text-palette-coffee-brown"
              >
                {formatPrice(subtotal)}
              </span>
            </div>

            {/* Actions */}
            <div className="space-y-2">
              <Link
                href="/checkout"
                onClick={closeDrawer}
                data-testid="drawer-checkout-btn"
                className="w-full py-3 px-4 rounded-xl bg-palette-coffee-brown hover:bg-palette-dark-espresso text-palette-soft-cream font-bold text-xs sm:text-sm text-center shadow-warm-xs transition-all duration-200 block"
              >
                متابعة إتمام الطلب
              </Link>

              <div className="flex items-center gap-2">
                <Link
                  href="/cart"
                  onClick={closeDrawer}
                  data-testid="drawer-view-cart-btn"
                  className="flex-1 py-2 px-3 rounded-lg border border-border-default hover:bg-surface-base text-palette-roasted-brown text-center text-xs font-semibold transition-colors"
                >
                  عرض السلة الكاملة
                </Link>

                <button
                  type="button"
                  onClick={clearCart}
                  data-testid="drawer-clear-cart-btn"
                  className="py-2 px-3 rounded-lg border border-transparent hover:border-red-200 text-red-700/80 hover:text-red-700 text-xs font-medium transition-colors cursor-pointer"
                >
                  تفريغ السلة
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
