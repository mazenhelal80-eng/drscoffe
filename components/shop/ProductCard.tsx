"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  GrindKey,
  DEFAULT_GRIND,
  GRIND_OPTIONS,
  formatPrice,
} from "@/lib/data/products";
import { useCart } from "@/lib/context/CartContext";
import QuickViewModal from "@/components/product/QuickViewModal";
import {
  type CatalogProduct,
  isCoffeeProductType,
} from "@/types/commerce";

interface ProductCardProps {
  product: CatalogProduct;
}

export default function ProductCard({ product }: ProductCardProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    product.variants[0]?.id ?? ""
  );
  const [selectedGrind, setSelectedGrind] = useState<GrindKey>(DEFAULT_GRIND);
  const [addedFeedback, setAddedFeedback] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isQuickViewOpen, setIsQuickViewOpen] = useState<boolean>(false);
  const { addCatalogItem } = useCart();

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];

  if (!activeVariant) return null;

  const isCoffee = isCoffeeProductType(product.product_type);
  const productDetailUrl = `/shop/${product.slug}`;

  const handleAddToCart = (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    addCatalogItem({
      product,
      variant: activeVariant,
      quantity: 1,
      grind: isCoffee ? selectedGrind : undefined,
      temperature: product.temperature_options[0],
    });
    setAddedFeedback(true);

    setTimeout(() => {
      setAddedFeedback(false);
      setIsSubmitting(false);
    }, 950);
  };

  return (
    <>
      <article
        id={`card-${product.slug}`}
        className="group flex flex-col justify-between h-full bg-surface-raised rounded-2xl border border-border-default hover:border-palette-warm-caramel/75 shadow-warm-xs hover:shadow-warm-md transition-all duration-300 overflow-hidden"
      >
        <div>
          {/* Primary Visual: Image (1:1 square) + Badges + Quick View */}
          <div className="relative aspect-square bg-palette-warm-cream/40 overflow-hidden">
            <Link
              href={productDetailUrl}
              className="block w-full h-full cursor-pointer"
              title={`عرض تفاصيل ${product.name_ar}`}
            >
              <Image
                src={product.image_url}
                alt={product.name_ar}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover group-hover:scale-105 transition-transform duration-500"
              />
            </Link>

            {/* Discount Badge (priority) or Product Badge */}
            {activeVariant.pricing.hasDiscount && activeVariant.pricing.discountLabel ? (
              <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold bg-red-600 text-white shadow-xs pointer-events-none">
                {activeVariant.pricing.discountLabel}
              </span>
            ) : product.badge_label ? (
              <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold bg-palette-coffee-brown text-palette-soft-cream shadow-xs border border-palette-warm-caramel/40 pointer-events-none">
                {product.badge_label}
              </span>
            ) : product.is_best_seller ? (
              <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold bg-palette-warm-caramel text-white shadow-xs pointer-events-none">
                الأكثر مبيعاً
              </span>
            ) : product.is_featured ? (
              <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-palette-warm-caramel text-palette-soft-cream shadow-xs pointer-events-none">
                مختار بعناية
              </span>
            ) : null}

            {/* Quick View Trigger */}
            <button
              type="button"
              onClick={() => setIsQuickViewOpen(true)}
              data-testid={`card-quickview-btn-${product.slug}`}
              className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[#FAF6F0]/95 text-[#2D1D13] border border-[#D8C1A7] hover:bg-[#2D1D13] hover:text-[#FAF6F0] hover:border-[#2D1D13] shadow-xs transition-all duration-200 cursor-pointer"
              aria-label={`معاينة سريعة لـ ${product.name_ar}`}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              <span>معاينة</span>
            </button>

            {/* Category & Origin */}
            <div className="absolute bottom-3 right-3 left-3 flex items-center justify-between gap-2 pointer-events-none">
              <span className="px-2.5 py-0.5 rounded-md text-[10px] font-medium bg-[#2D1D13]/80 backdrop-blur-xs text-[#FAF6F0]">
                {product.category_name_ar}
              </span>
              {product.origin && (
                <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#FAF6F0]/90 text-[#2D1D13]">
                  {product.origin}
                </span>
              )}
            </div>
          </div>

          {/* Card Body */}
          <div className="p-4 sm:p-5 space-y-3">
            {product.roast_level && (
              <span className="text-[11px] font-bold text-palette-warm-caramel block">
                {product.roast_level}
              </span>
            )}

            <div>
              <Link href={productDetailUrl} className="block group/title">
                <h3 className="text-base sm:text-lg font-bold text-palette-dark-espresso group-hover/title:text-palette-coffee-brown transition-colors leading-snug">
                  {product.name_ar}
                </h3>
              </Link>
              <p className="font-editorial text-xs text-palette-roasted-brown/80 tracking-wide" dir="ltr">
                {product.name_en}
              </p>
            </div>

            <p className="text-xs text-palette-roasted-brown leading-relaxed line-clamp-2 min-h-[2.4rem]">
              {product.description_ar}
            </p>

            {/* Flavor Notes */}
            {product.flavor_notes.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {product.flavor_notes.slice(0, 3).map((note) => (
                  <span
                    key={note}
                    className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-bg-secondary/90 text-palette-roasted-brown border border-border-subtle"
                  >
                    {note}
                  </span>
                ))}
              </div>
            )}

            {/* Dynamic Variant Selector (only available variants from DB) */}
            <div className="pt-1.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-palette-dark-espresso">
                  {isCoffee ? "الوزن:" : "الحجم / الخيار:"}
                </span>
                <span className="font-semibold text-palette-warm-caramel" dir="ltr">
                  {activeVariant.label_en || activeVariant.variant_key}
                </span>
              </div>
              <div
                role="group"
                aria-label={`خيارات ${product.name_ar}`}
                className="grid gap-1 p-1 bg-bg-secondary/75 rounded-xl border border-border-default"
                style={{
                  gridTemplateColumns: `repeat(${Math.min(product.variants.length, 4)}, minmax(0, 1fr))`,
                }}
              >
                {product.variants.map((v) => {
                  const isSelected = v.id === activeVariant.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      aria-label={v.label_ar}
                      aria-pressed={isSelected}
                      dir="ltr"
                      className={`py-1.5 px-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all duration-150 cursor-pointer text-center ${
                        isSelected
                          ? "bg-palette-coffee-brown text-palette-soft-cream shadow-xs"
                          : "text-palette-roasted-brown hover:text-palette-dark-espresso hover:bg-white/80"
                      }`}
                    >
                      {v.label_en || v.variant_key}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Grind Selector (Coffee products only) */}
            {isCoffee && (
              <div className="space-y-1">
                <label
                  htmlFor={`grind-${product.slug}`}
                  className="text-[11px] font-bold text-palette-dark-espresso block"
                >
                  درجة الطحن:
                </label>
                <div className="relative">
                  <select
                    id={`grind-${product.slug}`}
                    value={selectedGrind}
                    onChange={(e) => setSelectedGrind(e.target.value as GrindKey)}
                    data-testid={`card-grind-select-${product.slug}`}
                    className="w-full appearance-none pl-7 pr-3 py-1.5 rounded-xl bg-surface-base border border-border-default text-palette-dark-espresso text-xs font-medium focus:outline-none focus:border-palette-coffee-brown transition-colors cursor-pointer"
                  >
                    {GRIND_OPTIONS.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {opt.labelAr}
                      </option>
                    ))}
                  </select>
                  <span
                    aria-hidden="true"
                    className="absolute top-1/2 left-2.5 -translate-y-1/2 text-palette-roasted-brown pointer-events-none"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer: Dynamic Price (with Original + Discount) & Prominent "أضف للعربة" */}
        <div className="p-4 sm:p-5 pt-3 border-t border-border-subtle bg-bg-primary/50 flex items-center justify-between gap-2 sm:gap-3">
          <div className="shrink-0">
            <span className="text-[10px] sm:text-[11px] text-palette-roasted-brown block font-medium">
              السعر ({activeVariant.label_en || activeVariant.variant_key}):
            </span>
            <div className="flex items-baseline gap-1.5">
              <span
                data-price-display
                className="text-base sm:text-lg font-black text-palette-coffee-brown"
              >
                {formatPrice(activeVariant.pricing.finalPrice)}
              </span>
              {activeVariant.pricing.hasDiscount && (
                <span className="text-[11px] text-palette-roasted-brown/70 line-through font-semibold">
                  {formatPrice(activeVariant.pricing.originalPrice)}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={isSubmitting}
              data-testid={`card-add-btn-${product.slug}`}
              className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold shadow-warm-xs transition-all duration-200 cursor-pointer active:scale-95 disabled:opacity-75 disabled:cursor-not-allowed ${
                addedFeedback
                  ? "bg-palette-warm-caramel text-white"
                  : "bg-palette-coffee-brown hover:bg-palette-warm-caramel text-palette-soft-cream"
              }`}
              aria-label={`أضف ${product.name_ar} للعربة`}
            >
              {addedFeedback ? (
                <span className="flex items-center gap-1 text-white font-bold">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" aria-hidden="true">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span>تمت الإضافة</span>
                </span>
              ) : (
                <>
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                    <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
                    <line x1="3" y1="6" x2="21" y2="6" />
                    <path d="M16 10a4 4 0 01-8 0" />
                  </svg>
                  <span>أضف للعربة</span>
                </>
              )}
            </button>

            <Link
              href={productDetailUrl}
              className="inline-flex items-center justify-center p-2.5 rounded-xl text-xs font-semibold bg-palette-warm-cream hover:bg-palette-dark-espresso text-palette-dark-espresso hover:text-palette-soft-cream border border-border-default transition-all duration-200"
              title={`عرض تفاصيل ${product.name_ar}`}
              aria-label={`عرض تفاصيل ${product.name_ar}`}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
            </Link>
          </div>
        </div>
      </article>

      <QuickViewModal
        product={product}
        initialVariantId={activeVariant.id}
        initialGrind={selectedGrind}
        isOpen={isQuickViewOpen}
        onClose={() => setIsQuickViewOpen(false)}
      />
    </>
  );
}
