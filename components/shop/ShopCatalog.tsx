"use client";

import { useState, useMemo } from "react";
import { PRODUCTS } from "@/lib/data/products";
import ShopHeader from "./ShopHeader";
import CategoryFilter from "./CategoryFilter";
import CatalogControls from "./CatalogControls";
import ProductCard from "./ProductCard";
import EmptyState from "./EmptyState";
import { ContinueExploring } from "@/components/shared/ContinueExploring";

// Helper to normalize Arabic text for search matching
function normalizeArabic(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u065F]/g, "") // remove tashkeel
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .trim();
}

export default function ShopCatalog() {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedSort, setSelectedSort] = useState<string>("default");

  // Filtered and Sorted products
  const filteredProducts = useMemo(() => {
    let result = [...PRODUCTS];

    // 1. Category Filter
    if (selectedCategory !== "all") {
      result = result.filter((p) => p.category === selectedCategory);
    }

    // 2. Search Query Filter
    if (searchQuery.trim()) {
      const normalizedQuery = normalizeArabic(searchQuery);
      result = result.filter((p) => {
        const arNameNorm = normalizeArabic(p.name_ar);
        const enNameNorm = p.name_en.toLowerCase();
        const descNorm = normalizeArabic(p.description_ar);
        const roastNorm = normalizeArabic(p.roastLevel);
        const catNorm = normalizeArabic(p.categoryLabel);

        return (
          arNameNorm.includes(normalizedQuery) ||
          enNameNorm.includes(normalizedQuery) ||
          descNorm.includes(normalizedQuery) ||
          roastNorm.includes(normalizedQuery) ||
          catNorm.includes(normalizedQuery)
        );
      });
    }

    // 3. Sorting
    switch (selectedSort) {
      case "featured":
        result.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
        break;
      case "price-asc":
        result.sort((a, b) => a.prices["250g"] - b.prices["250g"]);
        break;
      case "price-desc":
        result.sort((a, b) => b.prices["250g"] - a.prices["250g"]);
        break;
      case "name-asc":
        result.sort((a, b) => a.name_ar.localeCompare(b.name_ar, "ar"));
        break;
      case "default":
      default:
        // Keep original curated array order
        break;
    }

    return result;
  }, [selectedCategory, searchQuery, selectedSort]);

  const isFilterActive = selectedCategory !== "all" || searchQuery.trim() !== "" || selectedSort !== "default";

  const handleResetFilters = () => {
    setSelectedCategory("all");
    setSearchQuery("");
    setSelectedSort("default");
  };

  return (
    <div className="min-h-screen bg-bg-primary pb-20">
      {/* 1. Header Banner */}
      <ShopHeader />

      {/* 2. Main Catalog Body */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 pt-8 sm:pt-12">
        <div className="space-y-8 sm:space-y-10">
          
          {/* Category Filter Pills */}
          <CategoryFilter
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
          />

          {/* Search, Sort, and Status Controls */}
          <CatalogControls
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedSort={selectedSort}
            onSortChange={setSelectedSort}
            totalFiltered={filteredProducts.length}
            totalProducts={PRODUCTS.length}
            onResetFilters={handleResetFilters}
            isFilterActive={isFilterActive}
          />

          {/* Products Grid or Empty State */}
          {filteredProducts.length > 0 ? (
            <div
              id="shop-product-grid"
              aria-live="polite"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7 lg:gap-8 pt-2"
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

      {/* Contextual Exploration */}
      <ContinueExploring
        preset="shop"
        title="استمر في استكشاف تجربة DR's Coffee"
        subtitle="تعرف على آلية وسياسة التوصيل بالسادات، أو تتبع شحنتك، أو استفسر عن توريد الجملة للكافيهات."
      />
    </div>
  );
}
