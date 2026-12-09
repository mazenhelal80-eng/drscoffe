"use client";

import { useState, useMemo, useEffect } from "react";
import type { CatalogCategory, CatalogProduct } from "@/types/commerce";
import ShopHeader from "./ShopHeader";
import CatalogControls from "./CatalogControls";
import ProductCard from "./ProductCard";
import EmptyState from "./EmptyState";
import { ContinueExploring } from "@/components/shared/ContinueExploring";

function normalizeArabic(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u065F]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .trim();
}

const SORT_LABELS: Record<string, string> = {
  featured: "الأصناف المميزة أولاً",
  "price-asc": "السعر: من الأقل للأعلى",
  "price-desc": "السعر: من الأعلى للأقل",
  "name-asc": "الاسم (أ - ي)",
};

interface ShopCatalogProps {
  categories: CatalogCategory[];
  products: CatalogProduct[];
}

function getMinPrice(product: CatalogProduct): number {
  if (product.variants.length === 0) return 0;
  return Math.min(...product.variants.map((v) => v.pricing.finalPrice));
}

export default function ShopCatalog({ categories, products }: ShopCatalogProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedSort, setSelectedSort] = useState<string>("default");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const catParam = params.get("category");
    if (catParam && categories.some((c) => c.slug === catParam || c.id === catParam)) {
      setSelectedCategory(catParam);
    }
  }, [categories]);

  const filteredProducts = useMemo(() => {
    let result = [...products];

    if (selectedCategory !== "all") {
      result = result.filter(
        (p) => p.category_slug === selectedCategory || p.category_id === selectedCategory
      );
    }

    if (searchQuery.trim()) {
      const normalizedQuery = normalizeArabic(searchQuery);
      result = result.filter((p) => {
        const arNameNorm = normalizeArabic(p.name_ar);
        const enNameNorm = p.name_en.toLowerCase();
        const descNorm = normalizeArabic(p.description_ar);
        const roastNorm = p.roast_level ? normalizeArabic(p.roast_level) : "";
        const catNorm = normalizeArabic(p.category_name_ar);
        const originNorm = p.origin ? normalizeArabic(p.origin) : "";
        const notesNorm = p.flavor_notes.length > 0 ? normalizeArabic(p.flavor_notes.join(" ")) : "";

        return (
          arNameNorm.includes(normalizedQuery) ||
          enNameNorm.includes(normalizedQuery) ||
          descNorm.includes(normalizedQuery) ||
          roastNorm.includes(normalizedQuery) ||
          catNorm.includes(normalizedQuery) ||
          originNorm.includes(normalizedQuery) ||
          notesNorm.includes(normalizedQuery)
        );
      });
    }

    switch (selectedSort) {
      case "featured":
        result.sort((a, b) => (b.is_featured ? 1 : 0) - (a.is_featured ? 1 : 0));
        break;
      case "price-asc":
        result.sort((a, b) => getMinPrice(a) - getMinPrice(b));
        break;
      case "price-desc":
        result.sort((a, b) => getMinPrice(b) - getMinPrice(a));
        break;
      case "name-asc":
        result.sort((a, b) => a.name_ar.localeCompare(b.name_ar, "ar"));
        break;
      default:
        break;
    }

    return result;
  }, [products, selectedCategory, searchQuery, selectedSort]);

  const isFilterActive =
    selectedCategory !== "all" ||
    searchQuery.trim() !== "" ||
    selectedSort !== "default";

  const activeCategoryName = categories.find(
    (c) => c.slug === selectedCategory || c.id === selectedCategory
  )?.name_ar;

  const handleResetFilters = () => {
    setSelectedCategory("all");
    setSearchQuery("");
    setSelectedSort("default");
  };

  return (
    <div className="min-h-screen bg-bg-primary pb-20">
      <ShopHeader />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 pt-8 sm:pt-10">
        <div className="space-y-6 sm:space-y-8">
          {/* Dynamic Category Filter Pills (from Supabase) */}
          <div className="w-full">
            <div className="mb-3">
              <h2 className="text-base sm:text-lg font-bold text-palette-dark-espresso">
                تصفح حسب الفئة
              </h2>
              <span className="text-xs text-palette-roasted-brown">
                التصنيفات المحدثة مباشرة من متجر DR&apos;s Coffee
              </span>
            </div>

            <div
              role="tablist"
              aria-label="تصنيفات متجر القهوة"
              className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none"
            >
              <button
                role="tab"
                aria-selected={selectedCategory === "all"}
                type="button"
                onClick={() => setSelectedCategory("all")}
                className={`shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer border ${
                  selectedCategory === "all"
                    ? "bg-palette-coffee-brown text-palette-soft-cream border-palette-coffee-brown shadow-warm-xs"
                    : "bg-surface-raised hover:bg-palette-warm-cream/70 text-palette-dark-espresso border-border-default"
                }`}
              >
                <span>كل الأصناف</span>
                <span
                  className={`text-[11px] px-1.5 py-0.5 rounded-md font-bold ${
                    selectedCategory === "all"
                      ? "bg-white/20 text-white"
                      : "bg-bg-secondary text-palette-roasted-brown"
                  }`}
                >
                  {products.length}
                </span>
              </button>

              {categories.map((cat) => {
                const count = products.filter((p) => p.category_id === cat.id).length;
                if (count === 0) return null;
                const isActive = selectedCategory === cat.slug;

                return (
                  <button
                    key={cat.id}
                    role="tab"
                    aria-selected={isActive}
                    type="button"
                    onClick={() => setSelectedCategory(cat.slug)}
                    className={`shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer border ${
                      isActive
                        ? "bg-palette-coffee-brown text-palette-soft-cream border-palette-coffee-brown shadow-warm-xs"
                        : "bg-surface-raised hover:bg-palette-warm-cream/70 text-palette-dark-espresso border-border-default"
                    }`}
                  >
                    <span>{cat.name_ar}</span>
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

          <CatalogControls
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedSort={selectedSort}
            onSortChange={setSelectedSort}
            totalFiltered={filteredProducts.length}
            totalProducts={products.length}
            onResetFilters={handleResetFilters}
            isFilterActive={isFilterActive}
          />

          {isFilterActive && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-palette-roasted-brown font-medium">الفلاتر النشطة:</span>
              {selectedCategory !== "all" && activeCategoryName && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory("all")}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-palette-warm-cream text-palette-dark-espresso border border-border-default cursor-pointer"
                >
                  <span>الفئة: {activeCategoryName} ×</span>
                </button>
              )}
              {searchQuery.trim() && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-palette-warm-cream text-palette-dark-espresso border border-border-default cursor-pointer"
                >
                  <span>بحث: &quot;{searchQuery.trim()}&quot; ×</span>
                </button>
              )}
              {selectedSort !== "default" && SORT_LABELS[selectedSort] && (
                <button
                  type="button"
                  onClick={() => setSelectedSort("default")}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-palette-warm-cream text-palette-dark-espresso border border-border-default cursor-pointer"
                >
                  <span>ترتيب: {SORT_LABELS[selectedSort]} ×</span>
                </button>
              )}
            </div>
          )}

          {filteredProducts.length > 0 ? (
            <div
              id="shop-product-grid"
              aria-live="polite"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7 pt-1"
            >
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <EmptyState onReset={handleResetFilters} />
          )}
        </div>
      </div>

      <ContinueExploring
        preset="shop"
        title="استمر في استكشاف تجربة DR's Coffee"
        subtitle="تعرف على آلية وسياسة التوصيل بالسادات، أو تصفح قائمة المشروبات المميزة."
      />
    </div>
  );
}
