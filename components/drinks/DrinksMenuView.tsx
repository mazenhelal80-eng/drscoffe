"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import type { CatalogCategory, CatalogProduct } from "@/types/commerce";
import DrinkCard from "./DrinkCard";

interface DrinksMenuViewProps {
  categories: CatalogCategory[];
  drinks: CatalogProduct[];
  initialCategory?: string;
}

type TempFilter = "all" | "hot_drinks" | "cold_drinks" | "drinks";

const TEMP_FILTERS: Array<{ key: TempFilter; label: string }> = [
  { key: "all", label: "الكل" },
  { key: "hot_drinks", label: "مشروبات ساخنة" },
  { key: "cold_drinks", label: "مثلجة ومنعشة" },
  { key: "drinks", label: "إسبريسو وابتكارات" },
];

export default function DrinksMenuView({
  categories,
  drinks,
  initialCategory = "all",
}: DrinksMenuViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [tempFilter, setTempFilter] = useState<TempFilter>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Visible categories based on the temperature/type filter
  const visibleCategories = useMemo(() => {
    return categories.filter((cat) => {
      if (tempFilter !== "all" && cat.type !== tempFilter) return false;
      return drinks.some((d) => d.category_id === cat.id);
    });
  }, [categories, drinks, tempFilter]);

  // Filtered drinks
  const filteredDrinks = useMemo(() => {
    let list = drinks;
    if (tempFilter !== "all") {
      list = list.filter((d) => d.product_type === tempFilter);
    }
    if (selectedCategory !== "all") {
      list = list.filter(
        (d) => d.category_slug === selectedCategory || d.category_id === selectedCategory
      );
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (d) =>
          d.name_ar.toLowerCase().includes(q) ||
          d.name_en.toLowerCase().includes(q) ||
          d.category_name_ar.toLowerCase().includes(q)
      );
    }
    return list;
  }, [drinks, tempFilter, selectedCategory, searchQuery]);

  // Grouped sections by category for effortless scanning
  const groupedSections = useMemo(() => {
    const sections: Array<{ category: CatalogCategory; items: CatalogProduct[] }> = [];
    for (const cat of visibleCategories) {
      if (selectedCategory !== "all" && cat.slug !== selectedCategory) continue;
      const items = filteredDrinks.filter((d) => d.category_id === cat.id);
      if (items.length > 0) {
        sections.push({ category: cat, items });
      }
    }
    return sections;
  }, [visibleCategories, filteredDrinks, selectedCategory]);

  const handleTempFilterChange = (next: TempFilter) => {
    setTempFilter(next);
    setSelectedCategory("all");
  };

  return (
    <div className="min-h-screen bg-bg-primary pb-20">
      {/* Header */}
      <section className="py-10 md:py-14 text-center bg-[#F5E8DA] border-b border-border-default/80 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FAF6F0] border border-[#B99A79]/50 text-[#765333] text-xs font-semibold mb-3">
            <span>قائمة المشروبات الطازجة</span>
            <span className="opacity-40">|</span>
            <span className="font-editorial text-xs">DR&apos;s Coffee Bar</span>
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#2D1D13] mb-3">
            قائمة المشروبات
          </h1>
          <p className="text-sm sm:text-base text-[#594536] max-w-2xl mx-auto">
            تصفح {categories.length} قسماً و{drinks.length} مشروباً ساخناً ومثلجاً محضّراً طازجاً، وأضفها مباشرة إلى عربة التسوق.
          </p>

          {/* Clean cross-navigation pill to Blends */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 text-xs font-semibold">
            <span className="px-3 py-1.5 rounded-lg bg-[#FAF6F0]/90 border border-[#D8C1A7] text-[#594536]">
              {categories.length} قسم • {drinks.length} مشروب
            </span>
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#2D1D13] text-[#FAF6F0] hover:bg-[#765333] transition-colors"
            >
              <span>تصفح قسم توليفات بن الدوك</span>
              <span aria-hidden="true">←</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Sticky Navigation & Filter Bar */}
      {drinks.length > 0 && (
        <div className="sticky top-14 md:top-16 z-30 bg-[#FAF6F0]/95 backdrop-blur-md border-b border-border-default/80 shadow-warm-xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 space-y-3">
            {/* Row 1: Temperature/Type Quick Filters + Search */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
                {TEMP_FILTERS.map((tf) => {
                  const active = tempFilter === tf.key;
                  const count =
                    tf.key === "all"
                      ? drinks.length
                      : drinks.filter((d) => d.product_type === tf.key).length;
                  return (
                    <button
                      key={tf.key}
                      type="button"
                      onClick={() => handleTempFilterChange(tf.key)}
                      className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                        active
                          ? "bg-[#2D1D13] text-[#FAF6F0] shadow-xs"
                          : "bg-white text-[#594536] border border-[#D8C1A7] hover:bg-[#F5E8DA]"
                      }`}
                    >
                      {tf.label} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full sm:w-64 shrink-0">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث عن مشروب..."
                  className="w-full pr-9 pl-3 py-2 rounded-xl bg-white border border-border-default text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-palette-warm-caramel"
                />
                <svg
                  className="w-4 h-4 text-palette-roasted-brown/70 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </div>
            </div>

            {/* Row 2: Category Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className={`shrink-0 px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  selectedCategory === "all"
                    ? "bg-palette-coffee-brown text-palette-soft-cream border-palette-coffee-brown shadow-xs"
                    : "bg-white text-palette-dark-espresso border-border-default hover:bg-palette-warm-cream"
                }`}
              >
                كل الأقسام ({visibleCategories.length})
              </button>
              {visibleCategories.map((cat) => {
                const count = drinks.filter((d) => d.category_id === cat.id).length;
                const isActive = selectedCategory === cat.slug;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.slug)}
                    className={`shrink-0 px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      isActive
                        ? "bg-palette-coffee-brown text-palette-soft-cream border-palette-coffee-brown shadow-xs"
                        : "bg-white text-palette-dark-espresso border-border-default hover:bg-palette-warm-cream"
                    }`}
                  >
                    {cat.name_ar} ({count})
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Main Grouped Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {groupedSections.length > 0 ? (
          <div className="space-y-12">
            {groupedSections.map(({ category, items }) => (
              <section
                key={category.id}
                id={`category-${category.slug}`}
                aria-labelledby={`heading-${category.slug}`}
                className="scroll-mt-44 space-y-5"
              >
                <div className="flex flex-wrap items-end justify-between gap-3 pb-3 border-b border-border-default/80">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h2
                        id={`heading-${category.slug}`}
                        className="text-xl sm:text-2xl font-bold text-[#2D1D13]"
                      >
                        {category.name_ar}
                      </h2>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#F5E8DA] text-[#765333]">
                        {items.length} صنف
                      </span>
                    </div>
                    {category.description_ar && (
                      <p className="text-xs sm:text-sm text-[#594536] mt-1">
                        {category.description_ar}
                      </p>
                    )}
                  </div>
                  {selectedCategory !== "all" && (
                    <button
                      type="button"
                      onClick={() => setSelectedCategory("all")}
                      className="text-xs font-bold text-[#765333] hover:text-[#A87545] transition-colors cursor-pointer"
                    >
                      عرض كل الأقسام ←
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {items.map((drink) => (
                    <DrinkCard key={drink.id} drink={drink} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className="bg-surface-raised rounded-2xl border border-border-default p-10 sm:p-14 text-center max-w-lg mx-auto space-y-4">
            <h2 className="text-lg font-bold text-palette-dark-espresso">
              {drinks.length === 0
                ? "قائمة المشروبات قيد التحديث حالياً"
                : "لا توجد مشروبات مطابقة للبحث"}
            </h2>
            <p className="text-xs sm:text-sm text-palette-roasted-brown leading-relaxed">
              {drinks.length === 0
                ? "يمكن لإدارة DR's Coffee إضافة المشروبات الساخنة والباردة وإضافاتها في أي وقت من لوحة التحكم، كما يمكنك تصفح توليفات بن الدوك المتاحة الآن."
                : "جرب البحث بكلمة أخرى أو عرض كل أقسام المشروبات."}
            </p>
            <div className="pt-2">
              {drinks.length === 0 ? (
                <Link
                  href="/shop"
                  className="inline-block px-6 py-2.5 rounded-xl bg-palette-coffee-brown hover:bg-palette-warm-caramel text-palette-soft-cream text-xs sm:text-sm font-bold transition-colors"
                >
                  تصفح توليفات بن الدوك
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setTempFilter("all");
                    setSelectedCategory("all");
                    setSearchQuery("");
                  }}
                  className="px-5 py-2 rounded-xl bg-palette-coffee-brown text-palette-soft-cream text-xs font-bold cursor-pointer"
                >
                  عرض كل المشروبات
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
