"use client";

import { GrindKey, GRIND_OPTIONS } from "@/lib/data/products";

interface GrindSelectorProps {
  selectedGrind: GrindKey;
  onSelect: (grind: GrindKey) => void;
  recommendedGrinds?: GrindKey[];
  variant?: "compact" | "detailed";
  productName?: string;
}

export default function GrindSelector({
  selectedGrind,
  onSelect,
  recommendedGrinds,
  variant = "detailed",
  productName,
}: GrindSelectorProps) {
  const ariaLabel = productName ? `درجة الطحن لـ ${productName}` : "اختيار درجة الطحن";

  if (variant === "compact") {
    return (
      <div
        role="group"
        aria-label={ariaLabel}
        className="flex flex-wrap gap-1.5"
      >
        {GRIND_OPTIONS.map((opt) => {
          const isSelected = selectedGrind === opt.key;
          const isRecommended = recommendedGrinds?.includes(opt.key);

          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => onSelect(opt.key)}
              aria-pressed={isSelected}
              title={opt.descriptionAr}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all duration-150 cursor-pointer border ${
                isSelected
                  ? "bg-palette-dark-espresso text-palette-soft-cream border-palette-dark-espresso shadow-2xs"
                  : isRecommended
                  ? "bg-palette-warm-cream/80 text-palette-coffee-brown border-palette-warm-caramel/60 hover:bg-palette-warm-cream"
                  : "bg-surface-base text-palette-roasted-brown border-border-default hover:border-palette-warm-caramel/60 hover:text-palette-dark-espresso"
              }`}
            >
              {opt.shortLabelAr}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="grid grid-cols-1 sm:grid-cols-2 gap-2"
    >
      {GRIND_OPTIONS.map((opt) => {
        const isSelected = selectedGrind === opt.key;
        const isRecommended = recommendedGrinds?.includes(opt.key);

        return (
          <button
            key={opt.key}
            type="button"
            onClick={() => onSelect(opt.key)}
            aria-pressed={isSelected}
            className={`p-3 rounded-xl border text-right transition-all duration-150 cursor-pointer flex items-start justify-between gap-2 ${
              isSelected
                ? "bg-palette-dark-espresso text-palette-soft-cream border-palette-dark-espresso shadow-warm-xs ring-2 ring-palette-warm-caramel/30"
                : "bg-surface-raised hover:bg-palette-warm-cream/50 text-palette-dark-espresso border-border-default"
            }`}
          >
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs sm:text-sm font-bold">{opt.labelAr}</span>
                {isRecommended && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                      isSelected
                        ? "bg-palette-warm-caramel text-white"
                        : "bg-palette-warm-caramel/15 text-palette-coffee-brown"
                    }`}
                  >
                    مقترح
                  </span>
                )}
              </div>
              <p
                className={`text-[11px] leading-snug ${
                  isSelected ? "text-palette-soft-cream/80" : "text-palette-roasted-brown"
                }`}
              >
                {opt.descriptionAr}
              </p>
            </div>
            <span
              className={`w-4 h-4 rounded-full border-2 shrink-0 mt-0.5 flex items-center justify-center ${
                isSelected
                  ? "border-palette-sand bg-palette-warm-caramel"
                  : "border-border-strong"
              }`}
              aria-hidden="true"
            >
              {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
            </span>
          </button>
        );
      })}
    </div>
  );
}
