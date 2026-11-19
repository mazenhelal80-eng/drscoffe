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
  const { addItem } = useCart();

  const currentPrice = product.prices[selectedWeight];
  const productDetailUrl = `/shop/${product.id}`;

  const handleAddToCart = () => {
    addItem(product.id, selectedWeight, 1);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1500);
  };

  return (
    <article
      id={`card-${product.id}`}
      className="group flex flex-col justify-between bg-surface-raised rounded-2xl border border-border-default/80 hover:border-brand-primary/40 shadow-warm-xs hover:shadow-warm-md transition-all duration-300 overflow-hidden"
    >
      <div>
        {/* Clickable Image Container with Badge and Category */}
        <Link
          href={productDetailUrl}
          className="block relative aspect-[4/3] bg-palette-warm-beige/30 overflow-hidden cursor-pointer"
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
            <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold bg-palette-coffee-brown text-palette-soft-cream shadow-xs">
              {product.badgeLabel}
            </span>
          ) : product.featured ? (
            <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-medium bg-palette-roasted-brown/90 text-palette-soft-cream shadow-xs">
              مختار بعناية
            </span>
          ) : null}

          {/* Category Pill */}
          <span className="absolute bottom-3 right-3 px-2.5 py-0.5 rounded-md text-[10px] font-medium bg-black/65 backdrop-blur-xs text-white">
            {product.categoryLabel}
          </span>
        </Link>

        {/* Body Content */}
        <div className="p-5 space-y-3">
          {/* Roast level */}
          <span className="text-[11px] font-medium text-palette-latte block">
            {product.roastLevel}
          </span>

          {/* Titles */}
          <div>
            <Link href={productDetailUrl} className="block group/title">
              <h3 className="text-lg font-bold text-palette-dark-espresso group-hover/title:text-palette-coffee-brown transition-colors">
                {product.name_ar}
              </h3>
            </Link>
            <p className="font-editorial text-xs text-palette-latte tracking-wide" dir="ltr">
              {product.name_en}
            </p>
          </div>

          {/* Description */}
          <p className="text-xs text-palette-roasted-brown leading-relaxed line-clamp-3">
            {product.description_ar}
          </p>

          {/* Interactive Weight Selector */}
          <div className="pt-2">
            <span className="text-[11px] font-semibold text-palette-roasted-brown block mb-1.5">
              اختر الوزن:
            </span>
            <div
              role="group"
              aria-label={`خيارات وزن ${product.name_ar}`}
              className="grid grid-cols-3 gap-1.5 p-1 bg-bg-secondary/60 rounded-xl border border-border-subtle"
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
                    className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer text-center ${
                      isSelected
                        ? "bg-palette-coffee-brown text-palette-soft-cream shadow-xs"
                        : "text-palette-roasted-brown hover:text-palette-dark-espresso hover:bg-white/60"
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

      {/* Footer: Price Display & Actions */}
      <div className="p-4 sm:p-5 pt-3 border-t border-border-subtle/70 bg-bg-primary/30 flex items-center justify-between gap-2 sm:gap-3">
        <div className="shrink-0">
          <span className="text-[10px] sm:text-[11px] text-palette-latte block">
            السعر لـ ({selectedWeight}):
          </span>
          <span data-price-display className="text-base sm:text-lg font-bold text-palette-coffee-brown">
            {formatPrice(currentPrice)}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleAddToCart}
            data-testid={`card-add-btn-${product.id}`}
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl text-xs font-semibold bg-palette-coffee-brown hover:bg-palette-dark-espresso text-palette-soft-cream shadow-2xs transition-all duration-200 cursor-pointer active:scale-95"
            aria-label={`أضف ${product.name_ar} إلى السلة`}
          >
            {addedFeedback ? (
              <span className="text-emerald-300 font-bold">تمت الإضافة ✓</span>
            ) : (
              <>
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <path d="M16 10a4 4 0 01-8 0" />
                </svg>
                <span>أضف للسلة</span>
              </>
            )}
          </button>

          <Link
            href={productDetailUrl}
            className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl text-xs font-semibold bg-palette-warm-beige hover:bg-palette-coffee-brown text-palette-coffee-brown hover:text-white transition-all duration-200"
            aria-label={`عرض تفاصيل ${product.name_ar}`}
          >
            <span className="hidden xs:inline">التفاصيل</span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </Link>
        </div>
      </div>
    </article>
  );
}
