"use client";

import { SHOP_CATEGORIES, PRODUCTS } from "@/lib/data/products";

interface CategoryFilterProps {
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
}

export default function CategoryFilter({
  selectedCategory,
  onSelectCategory,
}: CategoryFilterProps) {
  // Compute counts dynamically from PRODUCTS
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
          <span className="text-xs text-palette-latte">
            اختر التصنيف لعرض الأصناف المناسبة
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
              className={`shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer ${
                isActive
                  ? "bg-palette-coffee-brown text-palette-soft-cream shadow-warm-xs"
                  : "bg-surface-raised hover:bg-palette-warm-beige/60 text-palette-dark-espresso border border-border-default/80"
              }`}
            >
              <span aria-hidden="true">{cat.icon}</span>
              <span>{cat.name}</span>
              <span
                className={`text-[11px] px-1.5 py-0.5 rounded-md ${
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
