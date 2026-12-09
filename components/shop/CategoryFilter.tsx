"use client";

import { SHOP_CATEGORIES, PRODUCTS } from "@/lib/data/products";

interface CategoryFilterProps {
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
}

function CategoryIcon({ icon }: { icon: string }) {
  switch (icon) {
    case "blend":
      return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 3c-2.5 3-2.5 15 0 18" />
        </svg>
      );
    case "origin":
      return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <line x1="2" y1="12" x2="22" y2="12" />
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </svg>
      );
    case "espresso":
      return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
          <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
          <line x1="6" y1="2" x2="6" y2="5" />
          <line x1="10" y1="2" x2="10" y2="5" />
          <line x1="14" y1="2" x2="14" y2="5" />
        </svg>
      );
    default:
      return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
        </svg>
      );
  }
}

export default function CategoryFilter({
  selectedCategory,
  onSelectCategory,
}: CategoryFilterProps) {
  const getCategoryCount = (catId: string) => {
    if (catId === "all") return PRODUCTS.length;
    return PRODUCTS.filter((p) => p.category === catId).length;
  };

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-palette-dark-espresso">
            تصفح حسب الفئة
          </h2>
          <span className="text-xs text-palette-roasted-brown">
            اختر التصنيف لعرض الأصناف المناسبة لذوقك
          </span>
        </div>
      </div>

      {/* Filter Pills Scrollable Bar */}
      <div
        role="tablist"
        aria-label="تصنيفات متجر القهوة"
        className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none"
      >
        {SHOP_CATEGORIES.map((cat) => {
          const count = getCategoryCount(cat.id);
          const isActive = selectedCategory === cat.id;

          return (
            <button
              key={cat.id}
              role="tab"
              aria-selected={isActive}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              className={`shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer border ${
                isActive
                  ? "bg-palette-coffee-brown text-palette-soft-cream border-palette-coffee-brown shadow-warm-xs"
                  : "bg-surface-raised hover:bg-palette-warm-cream/70 text-palette-dark-espresso border-border-default"
              }`}
            >
              <CategoryIcon icon={cat.icon} />
              <span>{cat.name}</span>
              <span
                className={`text-[11px] px-1.5 py-0.5 rounded-md font-bold ${
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-bg-secondary text-palette-roasted-brown"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
