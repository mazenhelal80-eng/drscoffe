"use client";

import {
  Product,
  ProductWeightKey,
  getAvailableWeights,
  getVariantPrice,
  formatPrice,
} from "@/lib/data/products";

interface WeightSelectorProps {
  product: Product;
  selectedWeight: ProductWeightKey;
  onSelect: (weight: ProductWeightKey) => void;
  variant?: "compact" | "detailed";
}

export default function WeightSelector({
  product,
  selectedWeight,
  onSelect,
  variant = "compact",
}: WeightSelectorProps) {
  const availableWeights = getAvailableWeights(product);

  if (availableWeights.length === 0) return null;

  if (variant === "detailed") {
    return (
      <div
        role="group"
        aria-label={`اختر وزن ${product.name_ar}`}
        className="grid grid-cols-2 sm:grid-cols-4 gap-2.5"
      >
        {availableWeights.map((opt) => {
          const isSelected = selectedWeight === opt.key;
          const price = getVariantPrice(product, opt.key);

          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => onSelect(opt.key)}
              aria-label={opt.weightAr}
              aria-pressed={isSelected}
              className={`p-3 rounded-xl border text-center transition-all duration-200 cursor-pointer ${
                isSelected
                  ? "bg-palette-coffee-brown text-palette-soft-cream border-palette-coffee-brown shadow-warm-xs ring-2 ring-palette-warm-caramel/30"
                  : "bg-surface-raised hover:bg-palette-warm-cream/60 text-palette-dark-espresso border-border-default"
              }`}
            >
              <span className="block font-bold text-xs sm:text-sm" dir="ltr">
                {opt.label}
              </span>
              <span
                className={`block text-[11px] mt-0.5 font-medium ${
                  isSelected ? "text-palette-soft-cream/90" : "text-palette-roasted-brown"
                }`}
              >
                {formatPrice(price)}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label={`خيارات وزن ${product.name_ar}`}
      className="grid gap-1 p-1 bg-bg-secondary/75 rounded-xl border border-border-default"
      style={{ gridTemplateColumns: `repeat(${availableWeights.length}, minmax(0, 1fr))` }}
    >
      {availableWeights.map((opt) => {
        const isSelected = selectedWeight === opt.key;
        return (
          <button
            key={opt.key}
            type="button"
            onClick={() => onSelect(opt.key)}
            aria-label={opt.weightAr}
            aria-pressed={isSelected}
            dir="ltr"
            className={`py-1.5 px-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all duration-150 cursor-pointer text-center ${
              isSelected
                ? "bg-palette-coffee-brown text-palette-soft-cream shadow-xs"
                : "text-palette-roasted-brown hover:text-palette-dark-espresso hover:bg-white/80"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
