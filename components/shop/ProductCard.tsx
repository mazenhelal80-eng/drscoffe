"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Product, ProductWeightKey, WEIGHT_OPTIONS, formatPrice } from "@/lib/data/products";
import { useCart } from "@/lib/context/CartContext";

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const [selectedWeight, setSelectedWeight] = useState<ProductWeightKey>("250g");
  const [addedFeedback, setAddedFeedback] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const { addItem, openDrawer } = useCart();

  const currentPrice = product.prices[selectedWeight];
  const productDetailUrl = `/shop/${product.id}`;

  const handleOrderNow = (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    addItem(product.id, selectedWeight, 1);
    setAddedFeedback(true);

    // Provide immediate cart feedback & open drawer
    openDrawer();

    setTimeout(() => {
      setAddedFeedback(false);
      setIsSubmitting(false);
    }, 1200);
  };

  return (
    <article
      id={`card-${product.id}`}
      className="group flex flex-col justify-between h-full bg-surface-raised rounded-2xl sm:rounded-3xl border border-border-default hover:border-palette-warm-caramel/70 shadow-warm-xs hover:shadow-warm-md transition-all duration-300 overflow-hidden"
    >
      <div className="flex-1 flex flex-col">
        {/* 1. Image Container with Badges */}
        <Link
          href={productDetailUrl}
          className="block relative aspect-[16/11] sm:aspect-[4/3] bg-palette-warm-cream/40 overflow-hidden cursor-pointer shrink-0"
          title={`عرض تفاصيل ${product.name_ar}`}
        >
          <Image
            src={product.image}
            alt={product.name_ar}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover group-hover:scale-105 transition-transform duration-500"
          />

          {/* Badge Overlay */}
          {product.badgeLabel ? (
            <span className="absolute top-3.5 right-3.5 px-3 py-1 rounded-full text-xs font-bold bg-palette-coffee-brown text-palette-soft-cream shadow-xs border border-palette-warm-caramel/40">
              {product.badgeLabel}
            </span>
          ) : product.featured ? (
            <span className="absolute top-3.5 right-3.5 px-3 py-1 rounded-full text-xs font-semibold bg-palette-warm-caramel text-palette-soft-cream shadow-xs">
              مختار بعناية ★
            </span>
          ) : null}

          {/* Category Pill */}
          <span className="absolute bottom-3.5 right-3.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-black/75 backdrop-blur-xs text-white">
            {product.categoryLabel}
          </span>
        </Link>

        {/* 2. Middle Body Content */}
        <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            {/* Roast Level Tag */}
            <span className="text-[11px] font-bold text-palette-warm-caramel block uppercase tracking-wider">
              {product.roastLevel}
            </span>

            {/* Titles */}
            <div>
              <Link href={productDetailUrl} className="block group/title">
                <h3 className="text-lg sm:text-xl font-bold text-palette-dark-espresso leading-snug group-hover/title:text-palette-coffee-brown transition-colors">
                  {product.name_ar}
                </h3>
              </Link>
              <p className="font-editorial text-xs sm:text-sm text-palette-roasted-brown/75 tracking-wide mt-0.5" dir="ltr">
                {product.name_en}
              </p>
            </div>

            {/* Description */}
            <p className="text-xs sm:text-sm text-palette-roasted-brown leading-relaxed line-clamp-2">
              {product.description_ar}
            </p>
          </div>

          {/* 3. Interactive Weight Selector (Visual Separation) */}
          <div className="pt-3 border-t border-border-subtle/80">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-palette-dark-espresso">
                الوزن المختار:
              </span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-palette-warm-cream/60 text-palette-coffee-brown">
                {selectedWeight}
              </span>
            </div>
            <div
              role="group"
              aria-label={`خيارات وزن ${product.name_ar}`}
              className="grid grid-cols-3 gap-1.5 p-1 bg-bg-secondary/70 rounded-xl border border-border-default"
            >
              {WEIGHT_OPTIONS.map((opt) => {
                const isSelected = selectedWeight === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSelectedWeight(opt.key)}
                    aria-label={opt.weightAr}
                    aria-pressed={isSelected}
                    className={`h-9 sm:h-9 px-2 rounded-lg text-xs font-bold transition-all duration-150 cursor-pointer flex items-center justify-center text-center ${
                      isSelected
                        ? "bg-palette-coffee-brown text-palette-soft-cream shadow-xs border border-palette-warm-caramel/50"
                        : "text-palette-roasted-brown hover:text-palette-dark-espresso hover:bg-white/80"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 4. Bottom Area: Visually Separated Price Display & Action Buttons */}
      <div className="p-4 sm:p-5 border-t border-border-subtle bg-bg-primary/60 space-y-3">
        {/* Row 1: Price and Weight Display */}
        <div className="flex items-baseline justify-between">
          <div className="flex items-baseline gap-1.5">
            <span data-price-display className="text-xl sm:text-2xl font-black text-palette-coffee-brown font-mono">
              {formatPrice(currentPrice)}
            </span>
            <span className="text-xs text-palette-roasted-brown font-medium">
              / {selectedWeight}
            </span>
          </div>
          <span className="text-[11px] text-palette-latte font-medium">
            طحن طازج عند الطلب
          </span>
        </div>

        {/* Row 2: Action Buttons - Order Now + Details */}
        <div className="grid grid-cols-[1fr_auto] gap-2.5 items-center">
          <button
            type="button"
            onClick={handleOrderNow}
            disabled={isSubmitting}
            data-testid={`card-order-btn-${product.id}`}
            data-card-add-btn={`card-add-btn-${product.id}`}
            className={`h-11 px-4 rounded-xl text-xs sm:text-sm font-bold shadow-warm-xs transition-all duration-200 cursor-pointer active:scale-95 disabled:opacity-75 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${
              addedFeedback
                ? "bg-emerald-700 text-white"
                : "bg-palette-coffee-brown hover:bg-palette-dark-espresso text-palette-soft-cream"
            }`}
            aria-label={`اطلب ${product.name_ar} الآن`}
          >
            {addedFeedback ? (
              <span className="flex items-center gap-1.5 text-white font-bold animate-pulse">
                <span>تمت الإضافة للسلة</span>
                <span>✓</span>
              </span>
            ) : (
              <>
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <path d="M16 10a4 4 0 01-8 0" />
                </svg>
                <span>اطلب الآن</span>
              </>
            )}
          </button>

          <Link
            href={productDetailUrl}
            className="h-11 px-3.5 sm:px-4 rounded-xl text-xs font-bold bg-surface-base hover:bg-white text-palette-dark-espresso hover:text-palette-coffee-brown border border-border-default hover:border-palette-coffee-brown/50 transition-all duration-200 flex items-center justify-center gap-1.5 shadow-warm-xs shrink-0"
            title={`عرض تفاصيل ${product.name_ar}`}
            aria-label={`عرض تفاصيل ${product.name_ar}`}
          >
            <span>التفاصيل</span>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </Link>
        </div>
      </div>
    </article>
  );
}
