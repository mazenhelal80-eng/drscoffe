"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { useCart } from "@/lib/context/CartContext";
import { formatPrice, WEIGHT_OPTIONS } from "@/lib/data/products";
import { ContinueExploring } from "@/components/shared/ContinueExploring";

export default function CartPage() {
  const {
    items,
    totalCount,
    subtotal,
    isHydrated,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  const getWeightLabel = (key: string) => {
    const found = WEIGHT_OPTIONS.find((w) => w.key === key);
    return found ? found.label : key;
  };

  return (
    <div className="min-h-screen bg-bg-primary pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 pt-8">
        {/* Breadcrumb Navigation */}
        <nav aria-label="مسار التنقل" className="mb-6 text-xs sm:text-sm text-palette-latte">
          <ol className="flex items-center gap-2">
            <li>
              <Link href="/" className="hover:text-palette-dark-espresso transition-colors">
                الرئيسية
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="font-semibold text-palette-dark-espresso" aria-current="page">
              سلة المشتريات
            </li>
          </ol>
        </nav>

        {/* Page Title */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-4 border-b border-border-default/80">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-palette-dark-espresso">
              سلة المشتريات
            </h1>
            <p className="text-xs sm:text-sm text-palette-roasted-brown mt-1">
              راجع الأصناف المختارة والكميات قبل الانتقال لتأكيد الطلب.
            </p>
          </div>
          {isHydrated && items.length > 0 && (
            <span className="self-start sm:self-auto px-3 py-1 rounded-full text-xs font-semibold bg-palette-warm-beige text-palette-coffee-brown border border-palette-latte/20">
              {totalCount} منتجات في السلة
            </span>
          )}
        </div>

        {/* Main Cart Content */}
        {!isHydrated || items.length === 0 ? (
          <div className="bg-surface-raised rounded-2xl border border-border-default p-8 sm:p-14 text-center max-w-lg mx-auto shadow-warm-xs my-8 space-y-5">
            <div className="w-20 h-20 rounded-full bg-palette-warm-beige/50 text-palette-coffee-brown flex items-center justify-center mx-auto shadow-inner">
              <svg
                className="w-10 h-10"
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
            <div className="space-y-2">
              <h2 className="text-lg sm:text-xl font-bold text-palette-dark-espresso">
                سلة المشتريات فارغة
              </h2>
              <p className="text-xs sm:text-sm text-palette-roasted-brown leading-relaxed max-w-md mx-auto">
                لم تقم بإضافة أي أصناف بن بعد. يمكنك تصفح تشكيلتنا من البن الكولومبي، الإثيوبي، وتوليفات التحميص الطازجة.
              </p>
            </div>
            <div className="pt-2">
              <Link
                href="/shop"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-palette-coffee-brown text-palette-soft-cream font-bold text-sm hover:bg-palette-dark-espresso shadow-warm-xs transition-all duration-200"
              >
                <span>تصفح متجر القهوة</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M19 12H5M12 19l-7-7 7-7" />
                </svg>
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Items List (8 cols) */}
            <div className="lg:col-span-8 space-y-4">
              <div className="bg-surface-raised rounded-2xl border border-border-default/80 overflow-hidden shadow-warm-xs divide-y divide-border-subtle/80">
                {items.map((item) => (
                  <div
                    key={item.key}
                    data-testid={`cart-page-item-${item.key}`}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    {/* Item Thumbnail & Info */}
                    <div className="flex items-center gap-3.5">
                      <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-palette-warm-beige/30 shrink-0 border border-border-subtle">
                        <Image
                          src={item.product.image}
                          alt={item.product.name_ar}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      </div>
                      <div className="space-y-1">
                        <Link
                          href={`/shop/${item.product.id}`}
                          className="text-sm sm:text-base font-bold text-palette-dark-espresso hover:text-palette-coffee-brown transition-colors block"
                        >
                          {item.product.name_ar}
                        </Link>
                        <p className="font-editorial text-xs text-palette-latte" dir="ltr">
                          {item.product.name_en}
                        </p>
                        <div className="flex items-center gap-2 pt-0.5">
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-palette-warm-beige text-palette-coffee-brown">
                            حجم العبوة: {getWeightLabel(item.weight)}
                          </span>
                          <span className="text-xs text-palette-latte font-medium">
                            ({formatPrice(item.unitPrice)})
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Stepper, Total & Remove */}
                    <div className="flex items-center justify-between sm:justify-end gap-5 pt-2 sm:pt-0 border-t sm:border-t-0 border-border-subtle/60">
                      {/* Quantity Stepper */}
                      <div
                        className="inline-flex items-center rounded-xl border border-border-default bg-surface-base shadow-2xs overflow-hidden"
                        role="group"
                        aria-label={`تعديل كمية ${item.product.name_ar}`}
                      >
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.weight, -1)}
                          data-testid={`cart-page-decrement-${item.key}`}
                          className="w-8 h-8 flex items-center justify-center text-palette-dark-espresso hover:bg-palette-warm-beige/60 transition-colors cursor-pointer text-sm font-bold"
                          aria-label={`تقليل كمية ${item.product.name_ar}`}
                        >
                          -
                        </button>
                        <span
                          data-testid={`cart-page-qty-${item.key}`}
                          className="w-9 text-center text-xs sm:text-sm font-bold text-palette-dark-espresso select-none"
                        >
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.weight, 1)}
                          data-testid={`cart-page-increment-${item.key}`}
                          className="w-8 h-8 flex items-center justify-center text-palette-dark-espresso hover:bg-palette-warm-beige/60 transition-colors cursor-pointer text-sm font-bold"
                          aria-label={`زيادة كمية ${item.product.name_ar}`}
                        >
                          +
                        </button>
                      </div>

                      {/* Line Total */}
                      <div className="text-left sm:text-right min-w-[85px]">
                        <span className="text-[10px] text-palette-latte block">
                          الإجمالي
                        </span>
                        <span
                          data-testid={`cart-page-line-total-${item.key}`}
                          className="text-sm sm:text-base font-bold text-palette-coffee-brown"
                        >
                          {formatPrice(item.lineTotal)}
                        </span>
                      </div>

                      {/* Delete button */}
                      <button
                        type="button"
                        onClick={() => removeItem(item.productId, item.weight)}
                        data-testid={`cart-page-remove-${item.key}`}
                        className="text-palette-latte hover:text-red-700 transition-colors p-1.5 rounded-lg hover:bg-red-50 cursor-pointer"
                        aria-label={`حذف ${item.product.name_ar} من السلة`}
                        title="حذف الصنف"
                      >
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
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Bottom Actions under list */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                <Link
                  href="/shop"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-border-default bg-surface-raised hover:bg-palette-warm-beige/30 text-palette-roasted-brown text-xs sm:text-sm font-semibold transition-colors"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                  <span>مواصلة التسوق</span>
                </Link>

                <button
                  type="button"
                  onClick={clearCart}
                  data-testid="cart-page-clear-btn"
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-red-700/80 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                >
                  تفريغ السلة بالكامل
                </button>
              </div>
            </div>

            {/* Order Summary Sidebar (4 cols) */}
            <div className="lg:col-span-4">
              <div className="bg-surface-raised rounded-2xl border border-border-default/80 p-6 shadow-warm-xs space-y-5 sticky top-20">
                <h2 className="text-base sm:text-lg font-bold text-palette-dark-espresso pb-3 border-b border-border-subtle">
                  ملخص الطلب
                </h2>

                <div className="space-y-3 text-xs sm:text-sm">
                  <div className="flex items-center justify-between text-palette-roasted-brown">
                    <span>إجمالي الأصناف:</span>
                    <span className="font-semibold text-palette-dark-espresso">
                      {totalCount} منتج
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-palette-roasted-brown">
                    <span>المجموع الفرعي:</span>
                    <span
                      data-testid="cart-page-subtotal"
                      className="font-bold text-palette-coffee-brown"
                    >
                      {formatPrice(subtotal)}
                    </span>
                  </div>

                  {/* Delivery Note */}
                  <div className="p-3 rounded-xl bg-palette-warm-beige/40 border border-palette-latte/20 space-y-1">
                    <div className="flex items-center gap-1.5 text-palette-dark-espresso font-semibold">
                      <svg className="w-4 h-4 text-palette-coffee-brown shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="16" x2="12" y2="12" />
                        <line x1="12" y1="8" x2="12.01" y2="8" />
                      </svg>
                      <span>رسوم التوصيل:</span>
                    </div>
                    <p className="text-[11px] text-palette-roasted-brown font-medium">
                      سيتم تأكيد رسوم التوصيل من المتجر
                    </p>
                    <p className="text-[10px] text-palette-latte">
                      حسب موقع التوصيل في أحياء ومناطق مدينة السادات.
                    </p>
                  </div>

                  {/* Payment Method Badge */}
                  <div className="flex items-center justify-between text-palette-roasted-brown text-xs pt-1">
                    <span>طريقة الدفع:</span>
                    <span className="font-semibold text-palette-dark-espresso bg-surface-base px-2.5 py-1 rounded-md border border-border-subtle">
                      الدفع عند الاستلام (COD)
                    </span>
                  </div>

                  {/* Subtotal / Estimate */}
                  <div className="pt-3 border-t border-border-subtle flex items-center justify-between text-base sm:text-lg">
                    <span className="font-bold text-palette-dark-espresso">
                      المجموع المبدئي:
                    </span>
                    <span className="font-bold text-palette-coffee-brown">
                      {formatPrice(subtotal)}
                    </span>
                  </div>
                </div>

                {/* Checkout CTA */}
                <div className="pt-2">
                  <Link
                    href="/checkout"
                    data-testid="cart-page-checkout-btn"
                    className="w-full py-3.5 px-6 rounded-xl bg-palette-coffee-brown hover:bg-palette-dark-espresso text-palette-soft-cream font-bold text-sm text-center shadow-warm-xs hover:shadow-warm-md transition-all duration-200 block"
                  >
                    متابعة إتمام الطلب
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Contextual Exploration */}
      <ContinueExploring
        preset="delivery"
        title="واصل استكشاف خياراتك"
        subtitle="تعرف على آلية توصيل القهوة بالسادات، أو تتبع طلباتك السابقة بسهولة."
      />
    </div>
  );
}
