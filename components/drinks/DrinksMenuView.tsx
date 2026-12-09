"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import type { CatalogCategory, CatalogProduct } from "@/types/commerce";
import DrinkCard from "./DrinkCard";

interface DrinksMenuViewProps {
  categories: CatalogCategory[];
  drinks: CatalogProduct[];
}

export default function DrinksMenuView({ categories, drinks }: DrinksMenuViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const filteredDrinks = useMemo(() => {
    let list = [...drinks];
    if (selectedCategory !== "all") {
      list = list.filter((d) => d.category_slug === selectedCategory || d.category_id === selectedCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (d) =>
          d.name_ar.toLowerCase().includes(q) ||
          d.name_en.toLowerCase().includes(q) ||
          d.description_ar.toLowerCase().includes(q)
      );
    }
    return list;
  }, [drinks, selectedCategory, searchQuery]);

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
            قائمة المشروبات الساخنة والمثلجة
          </h1>
          <p className="text-sm sm:text-base text-[#594536] max-w-2xl mx-auto">
            خصّص مشروبك المفضل بالحجم وطريقة التقديم والإضافات التي تفضلها، وأضفه مباشرة إلى نفس عربة التسوق مع أصناف البن.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        {/* Dynamic Category Tabs & Search */}
        {drinks.length > 0 && (
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className={`shrink-0 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                  selectedCategory === "all"
                    ? "bg-palette-coffee-brown text-palette-soft-cream border-palette-coffee-brown"
                    : "bg-surface-raised text-palette-dark-espresso border-border-default hover:bg-palette-warm-cream"
                }`}
              >
                كل المشروبات ({drinks.length})
              </button>
              {categories.map((cat) => {
                const count = drinks.filter((d) => d.category_id === cat.id).length;
                if (count === 0) return null;
                const isActive = selectedCategory === cat.slug;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.slug)}
                    className={`shrink-0 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                      isActive
                        ? "bg-palette-coffee-brown text-palette-soft-cream border-palette-coffee-brown"
                        : "bg-surface-raised text-palette-dark-espresso border-border-default hover:bg-palette-warm-cream"
                    }`}
                  >
                    {cat.name_ar} ({count})
                  </button>
                );
              })}
            </div>

            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن مشروب..."
              className="w-full md:w-64 px-4 py-2 rounded-xl bg-surface-raised border border-border-default text-xs sm:text-sm"
            />
          </div>
        )}

        {/* Drinks Grid or Clean Empty State */}
        {filteredDrinks.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredDrinks.map((drink) => (
              <DrinkCard key={drink.id} drink={drink} />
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
                ? "يمكن لإدارة DR's Coffee إضافة المشروبات الساخنة والباردة وإضافاتها في أي وقت من لوحة التحكم، كما يمكنك تصفح أصناف البن المتاحة الآن."
                : "جرب البحث بكلمة أخرى أو عرض كل المشروبات."}
            </p>
            <div className="pt-2">
              {drinks.length === 0 ? (
                <Link
                  href="/shop"
                  className="inline-block px-6 py-2.5 rounded-xl bg-palette-coffee-brown hover:bg-palette-warm-caramel text-palette-soft-cream text-xs sm:text-sm font-bold transition-colors"
                >
                  تصفح أصناف القهوة والبن
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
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
