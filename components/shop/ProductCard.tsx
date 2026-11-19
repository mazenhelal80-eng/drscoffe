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
      className="group flex flex-col justify-between bg-surface-raised rounded-2xl border border-border-default hover:border-palette-warm-caramel/70 shadow-warm-xs hover:shadow-warm-md transition-all duration-300 overflow-hidden"
    >
      <div>
        {/* Clickable Image Container with Badge and Category */}
        <Link
          href={productDetailUrl}
          className="block relative aspect-[4/3] bg-palette-warm-cream/40 overflow-hidden cursor-pointer"
          title={`عرض تفاصيل ${product.name_ar}`}
        >
          <Image
            src={product.image}
            alt={product.name_ar}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover group-hover:scale-105 transition-transform duration-500"
          />

          {/* Badge */}
          {product.badgeLabel ? (
            <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold bg-palette-coffee-brown text-palette-soft-cream shadow-xs border border-palette-warm-caramel/40">
              {product.badgeLabel}
            </span>
          ) : product.featured ? (
            <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-palette-warm-caramel text-palette-soft-cream shadow-xs">
              مختار بعناية ★
            </span>
          ) : null}

          {/* Category Pill */}
          <span className="absolute bottom-3 right-3 px-2.5 py-0.5 rounded-md text-[10px] font-medium bg-black/70 backdrop-blur-xs text-white">
            {product.categoryLabel}
          </span>
        </Link>

        {/* Body Content */}
        <div className="p-5 space-y-3">
          {/* Roast level */}
          <span className="text-[11px] font-bold text-palette-warm-caramel block">
            {product.roastLevel}
          </span>

          {/* Titles */}
          <div>
            <Link href={productDetailUrl} className="block group/title">
              <h3 className="text-lg font-bold text-palette-dark-espresso group-hover/title:text-palette-coffee-brown transition-colors">
                {product.name_ar}
              </h3>
            </Link>
            <p className="font-editorial text-xs text-palette-roasted-brown/80 tracking-wide" dir="ltr">
              {product.name_en}
            </p>
          </div>

          {/* Description */}
          <p className="text-xs text-palette-roasted-brown leading-relaxed line-clamp-2">
            {product.description_ar}
          </p>

          {/* Interactive Weight Selector */}
          <div className="pt-2">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold text-palette-dark-espresso">
                الوزن المختار:
              </span>
              <span className="text-[11px] font-medium text-palette-warm-caramel">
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
                    className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all duration-150 cursor-pointer text-center ${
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

      {/* Footer: Price Display & Prominent Order Action */}
      <div className="p-4 sm:p-5 pt-3 border-t border-border-subtle bg-bg-primary/50 flex items-center justify-between gap-2 sm:gap-3">
        <div className="shrink-0">
          <span className="text-[10px] sm:text-[11px] text-palette-roasted-brown block font-medium">
            السعر ({selectedWeight}):
          </span>
          <span data-price-display className="text-base sm:text-lg font-black text-palette-coffee-brown">
            {formatPrice(currentPrice)}
          </span>
        </div>

        {/* Action Buttons: Prominent "اطلب الآن" + "التفاصيل" */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleOrderNow}
            disabled={isSubmitting}
            data-testid={`card-order-btn-${product.id}`}
            data-card-add-btn={`card-add-btn-${product.id}`}
            className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold shadow-warm-xs transition-all duration-200 cursor-pointer active:scale-95 disabled:opacity-75 disabled:cursor-not-allowed ${
              addedFeedback
                ? "bg-palette-warm-caramel text-white"
                : "bg-palette-coffee-brown hover:bg-palette-warm-caramel text-palette-soft-cream"
            }`}
            aria-label={`اطلب ${product.name_ar} الآن`}
          >
            {addedFeedback ? (
              <span className="flex items-center gap-1 text-white font-bold animate-pulse">
                <span>تمت الإضافة</span>
                <span>✓</span>
              </span>
            ) : (
              <>
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
            className="inline-flex items-center justify-center p-2 sm:px-2.5 sm:py-2 rounded-xl text-xs font-semibold bg-palette-warm-cream hover:bg-palette-warm-caramel text-palette-coffee-brown hover:text-white border border-border-default transition-all duration-200"
            title={`عرض تفاصيل ${product.name_ar}`}
            aria-label={`عرض تفاصيل ${product.name_ar}`}
          >
            <span className="hidden md:inline">التفاصيل</span>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </Link>
        </div>
      </div>
    </article>
  );
}
