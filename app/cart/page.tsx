"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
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
import { ContinueExploring } from "@/components/shared/ContinueExploring";

export default function CartPage() {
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

  return (
    <div className="min-h-screen bg-bg-primary pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 pt-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-4 border-b border-border-default/80">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-palette-dark-espresso">
              عربة التسوق
            </h1>
            <p className="text-xs sm:text-sm text-palette-roasted-brown mt-1">
              كل أصناف البن والمشروبات المختارة في عربة واحدة.
            </p>
          </div>
          {isHydrated && items.length > 0 && (
            <span className="self-start sm:self-auto px-3.5 py-1.5 rounded-full text-xs font-semibold bg-palette-warm-cream text-palette-coffee-brown border border-border-default">
              {totalCount} عنصر{totalWeightGrams > 0 ? ` • ${formatTotalWeight(totalWeightGrams)}` : ""}
            </span>
          )}
        </div>

        {!isHydrated || items.length === 0 ? (
          <div className="bg-surface-raised rounded-2xl border border-border-default p-10 text-center max-w-lg mx-auto space-y-4">
            <h2 className="text-lg font-bold text-palette-dark-espresso">عربة التسوق فارغة</h2>
            <p className="text-xs sm:text-sm text-palette-roasted-brown">
              تصفح أصناف البن الطازج أو قائمة المشروبات وأضف ما تفضل إلى عربتك.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Link href="/shop" className="px-5 py-2.5 rounded-xl bg-palette-coffee-brown text-palette-soft-cream text-xs sm:text-sm font-bold">
                تصفح المتجر
              </Link>
              <Link href="/drinks" className="px-5 py-2.5 rounded-xl border border-border-default bg-surface-base text-palette-dark-espresso text-xs sm:text-sm font-bold">
                قائمة المشروبات
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 space-y-4">
              <div className="bg-surface-raised rounded-2xl border border-border-default overflow-hidden shadow-warm-xs divide-y divide-border-subtle">
                {items.map((item) => {
                  const liveProd = catalogProducts.find(
                    (p) => p.id === item.productId || p.slug === item.productSlug
                  );
                  const isCoffee = isCoffeeProductType(item.productType);
                  const isDrink = isDrinkProductType(item.productType);

                  return (
                    <div key={item.key} className="p-4 sm:p-5 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5">
                          <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-palette-warm-cream/40 shrink-0 border border-border-subtle">
                            <Image src={item.productImage} alt={item.productNameAr} fill sizes="80px" className="object-cover" />
                          </div>
                          <div className="space-y-1">
                            <Link href={`/shop/${item.productSlug}`} className="text-sm sm:text-base font-bold text-palette-dark-espresso hover:text-palette-coffee-brown block">
                              {item.productNameAr}
                            </Link>
                            <div className="flex items-center gap-2 text-xs">
                              <span className="font-bold text-palette-coffee-brown">{formatPrice(item.unitPrice)}</span>
                              {item.discountAmountPerUnit > 0 && (
                                <span className="line-through text-palette-roasted-brown/60">
                                  {formatPrice(item.originalUnitPrice + item.addonsUnitTotal)}
                                </span>
                              )}
                            </div>
                            {item.addons.length > 0 && (
                              <p className="text-[11px] text-palette-roasted-brown">
                                إضافات: {item.addons.map((a) => a.name_ar).join("، ")}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-5">
                          <div className="inline-flex items-center rounded-xl border border-border-default bg-surface-base overflow-hidden">
                            <button type="button" onClick={() => updateQuantity(item.key, -1)} className="w-8 h-8 font-bold cursor-pointer">-</button>
                            <span className="w-9 text-center text-xs sm:text-sm font-bold">{item.quantity}</span>
                            <button type="button" onClick={() => updateQuantity(item.key, 1)} className="w-8 h-8 font-bold cursor-pointer">+</button>
                          </div>

                          <div className="text-left sm:text-right min-w-[90px]">
                            <span className="text-sm sm:text-base font-black text-palette-coffee-brown">
                              {formatPrice(item.lineTotal)}
                            </span>
                          </div>

                          <button type="button" onClick={() => removeItem(item.key)} className="text-red-700 hover:bg-red-50 p-1.5 rounded-lg text-xs font-bold cursor-pointer">
                            حذف
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-border-subtle/50">
                        {liveProd && liveProd.variants.length > 0 && (
                          <div>
                            <label className="block text-[11px] font-semibold text-palette-roasted-brown mb-1">
                              {isDrink ? "الحجم:" : "وزن العبوة:"}
                            </label>
                            <select
                              value={item.variantId}
                              onChange={(e) => {
                                const nextVar = liveProd.variants.find((v) => v.id === e.target.value);
                                if (nextVar) updateItemConfig(item.key, { variant: nextVar });
                              }}
                              className="w-full px-3 py-2 rounded-xl bg-surface-base border border-border-default text-xs font-semibold cursor-pointer"
                            >
                              {liveProd.variants.map((v) => (
                                <option key={v.id} value={v.id}>{v.label_ar}</option>
                              ))}
                            </select>
                          </div>
                        )}

                        {isCoffee && item.grind && (
                          <div>
                            <label className="block text-[11px] font-semibold text-palette-roasted-brown mb-1">درجة الطحن:</label>
                            <select
                              value={item.grind}
                              onChange={(e) => updateItemConfig(item.key, { grind: e.target.value as GrindKey })}
                              className="w-full px-3 py-2 rounded-xl bg-surface-base border border-border-default text-xs font-semibold cursor-pointer"
                            >
                              {GRIND_OPTIONS.map((opt) => (
                                <option key={opt.key} value={opt.key}>{opt.labelAr}</option>
                              ))}
                            </select>
                          </div>
                        )}

                        {isDrink && liveProd && liveProd.temperature_options.length > 0 && (
                          <div>
                            <label className="block text-[11px] font-semibold text-palette-roasted-brown mb-1">التقديم:</label>
                            <select
                              value={item.temperature || liveProd.temperature_options[0]}
                              onChange={(e) => updateItemConfig(item.key, { temperature: e.target.value as TemperatureOption })}
                              className="w-full px-3 py-2 rounded-xl bg-surface-base border border-border-default text-xs font-semibold cursor-pointer"
                            >
                              {liveProd.temperature_options.map((t) => (
                                <option key={t} value={t}>{t === "hot" ? "ساخن (Hot)" : "مثلج (Iced)"}</option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-3 pt-2">
                <Link href="/shop" className="px-4 py-2.5 rounded-xl border border-border-default bg-surface-raised text-xs sm:text-sm font-semibold">
                  مواصلة التسوق
                </Link>
                <button type="button" onClick={clearCart} className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-red-700 hover:bg-red-50 cursor-pointer">
                  تفريغ العربة
                </button>
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="bg-surface-raised rounded-2xl border border-border-default p-6 shadow-warm-xs space-y-4 sticky top-20">
                <h2 className="text-base sm:text-lg font-bold text-palette-dark-espresso pb-3 border-b border-border-subtle">
                  ملخص الطلب
                </h2>

                <div className="space-y-2.5 text-xs sm:text-sm">
                  {discountTotal > 0 && (
                    <>
                      <div className="flex justify-between text-palette-roasted-brown">
                        <span>المجموع قبل الخصم:</span>
                        <span className="line-through">{formatPrice(originalSubtotal)}</span>
                      </div>
                      <div className="flex justify-between text-emerald-700 font-bold">
                        <span>إجمالي التوفير:</span>
                        <span>-{formatPrice(discountTotal)}</span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between text-palette-roasted-brown">
                    <span>المجموع الفرعي:</span>
                    <span data-testid="cart-page-subtotal" className="font-bold text-palette-coffee-brown">
                      {formatPrice(subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-palette-roasted-brown">
                    <span>رسوم التوصيل:</span>
                    <span className="font-semibold text-palette-coffee-brown">تُحدَّد من الفرع</span>
                  </div>
                </div>

                <Link
                  href="/checkout"
                  data-testid="cart-page-checkout-btn"
                  className="w-full py-3.5 px-6 rounded-xl bg-palette-coffee-brown hover:bg-palette-warm-caramel text-palette-soft-cream font-bold text-sm text-center block transition-all"
                >
                  متابعة إتمام الطلب ({formatPrice(subtotal)})
                </Link>
              </div>
            </div>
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
