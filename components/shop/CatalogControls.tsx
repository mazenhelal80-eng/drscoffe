"use client";

interface CatalogControlsProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedSort: string;
  onSortChange: (sort: string) => void;
  totalFiltered: number;
  totalProducts: number;
  onResetFilters: () => void;
  isFilterActive: boolean;
}

export default function CatalogControls({
  searchQuery,
  onSearchChange,
  selectedSort,
  onSortChange,
  totalFiltered,
  totalProducts,
  onResetFilters,
  isFilterActive,
}: CatalogControlsProps) {
  return (
    <div className="w-full space-y-4">
      {/* Search Input & Sort Dropdown Row */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        {/* Search Input Box */}
        <div className="relative flex-1">
          <span
            aria-hidden="true"
            className="absolute top-1/2 right-3.5 -translate-y-1/2 text-palette-latte pointer-events-none"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </span>

          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="ابحث بالاسم، الصنف، النكهة، التحميص (مثال: كولومبي، إسبريسو، كافيين)..."
            aria-label="البحث في قائمة أصناف القهوة"
            className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-surface-raised border border-border-default/80 text-palette-dark-espresso placeholder:text-palette-latte/70 text-xs sm:text-sm focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary transition-colors"
          />

          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="مسح نص البحث"
              className="absolute top-1/2 left-3 -translate-y-1/2 p-1 text-palette-latte hover:text-palette-dark-espresso transition-colors"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
        </div>

        {/* Sort Select */}
        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="catalog-sort" className="text-xs font-medium text-palette-roasted-brown whitespace-nowrap">
            ترتيب:
          </label>
          <div className="relative">
            <select
              id="catalog-sort"
              value={selectedSort}
              onChange={(e) => onSortChange(e.target.value)}
              aria-label="ترتيب المنتجات"
              className="appearance-none pl-8 pr-3.5 py-2.5 rounded-xl bg-surface-raised border border-border-default/80 text-palette-dark-espresso text-xs sm:text-sm font-medium focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary transition-colors cursor-pointer"
            >
              <option value="default">الترتيب الافتراضي</option>
              <option value="featured">الأصناف المميزة أولاً</option>
              <option value="price-asc">السعر: من الأقل للأعلى</option>
              <option value="price-desc">السعر: من الأعلى للأقل</option>
              <option value="name-asc">الاسم (أ - ي)</option>
            </select>
            <span
              aria-hidden="true"
              className="absolute top-1/2 left-2.5 -translate-y-1/2 text-palette-latte pointer-events-none"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </span>
          </div>
        </div>
      </div>

      {/* Results Status & Reset Bar */}
      <div className="flex items-center justify-between text-xs text-palette-roasted-brown pt-1">
        <span className="font-medium">
          عرض {totalFiltered} من أصل {totalProducts} أصناف
        </span>

        {isFilterActive && (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1.5 text-xs text-palette-coffee-brown hover:text-palette-roasted-brown underline font-semibold transition-colors cursor-pointer"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            <span>إعادة ضبط الفلاتر والبحث</span>
          </button>
        )}
      </div>
    </div>
  );
}
