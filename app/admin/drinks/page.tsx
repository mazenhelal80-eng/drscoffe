"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import AdminShell from "@/components/admin/AdminShell";
import { formatPrice } from "@/lib/data/products";
import { isDrinkProductType } from "@/types/commerce";

interface AddonRow {
  id: string;
  product_id: string | null;
  name_ar: string;
  name_en: string;
  price: number;
  is_available: boolean;
  display_order: number;
}

interface DrinkCategoryRow {
  id: string;
  name_ar: string;
  type: string;
}

interface DrinkProductRow {
  id: string;
  slug: string;
  category_id: string;
  name_ar: string;
  name_en: string;
  image_url: string;
  product_type: string;
  is_published: boolean;
  is_active: boolean;
  temperature_options?: string[];
  product_variants?: Array<{ id: string; label_ar: string; price: number; is_available: boolean }>;
}

export default function AdminDrinksPage() {
  const [addons, setAddons] = useState<AddonRow[]>([]);
  const [drinks, setDrinks] = useState<DrinkProductRow[]>([]);
  const [categories, setCategories] = useState<DrinkCategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  // Add-on creation form
  const [nameAr, setNameAr] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [price, setPrice] = useState("15");
  const [productId, setProductId] = useState("");
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [aRes, pRes] = await Promise.all([
        fetch("/api/admin/addons"),
        fetch("/api/admin/products"),
      ]);
      const [aData, pData] = await Promise.all([aRes.json(), pRes.json()]);
      setAddons(aData.addons || []);
      const allProds = (pData.products || []) as DrinkProductRow[];
      const allCats = (pData.categories || []) as DrinkCategoryRow[];
      setDrinks(allProds.filter((p) => isDrinkProductType(p.product_type)));
      setCategories(allCats.filter((c) => isDrinkProductType(c.type)));
    } catch {
      setNotice({ type: "err", text: "فشل تحميل بيانات المشروبات والإضافات." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c.name_ar])), [categories]);

  const filteredDrinks = useMemo(() => {
    return drinks.filter((d) => {
      if (categoryFilter !== "all" && d.category_id !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          d.name_ar.toLowerCase().includes(q) ||
          d.name_en.toLowerCase().includes(q) ||
          (catMap.get(d.category_id) || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [drinks, categoryFilter, search, catMap]);

  const toggleDrinkPublished = async (drink: DrinkProductRow) => {
    const res = await fetch("/api/admin/products", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "toggle_product",
        productId: drink.id,
        field: "is_published",
        value: !drink.is_published,
      }),
    });
    if (res.ok) {
      setNotice({ type: "ok", text: `تم تحديث حالة «${drink.name_ar}» بنجاح.` });
      await loadData();
    }
  };

  const deleteDrink = async (drink: DrinkProductRow) => {
    if (!confirm(`هل تريد حذف المشروب «${drink.name_ar}» نهائياً؟`)) return;
    const res = await fetch(`/api/admin/products?id=${encodeURIComponent(drink.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setNotice({ type: "ok", text: `تم حذف «${drink.name_ar}» بنجاح.` });
      await loadData();
    }
  };

  const handleCreateAddon = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/addons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name_ar: nameAr,
          name_en: nameEn,
          price: Number(price),
          product_id: productId || null,
          is_available: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "فشل إضافة الإضافة.");
      setNameAr("");
      setNameEn("");
      setPrice("15");
      setProductId("");
      setNotice({ type: "ok", text: "تمت إضافة الإضافة بنجاح." });
      await loadData();
    } catch (err: unknown) {
      setNotice({ type: "err", text: err instanceof Error ? err.message : "خطأ." });
    } finally {
      setSaving(false);
    }
  };

  const toggleAddon = async (addon: AddonRow) => {
    await fetch("/api/admin/addons", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: addon.id, is_available: !addon.is_available }),
    });
    await loadData();
  };

  const deleteAddon = async (id: string) => {
    if (!confirm("هل تريد حذف هذه الإضافة؟")) return;
    await fetch(`/api/admin/addons?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await loadData();
  };

  return (
    <AdminShell
      title="قائمة المشروبات والإضافات"
      subtitle="تحكم كامل في جميع أقسام المشروبات والأسعار والصور وحالة النشر والإضافات الاختيارية."
      actions={
        <>
          <Link
            href="/admin/products?newType=drinks"
            className="px-4 py-2 rounded-xl bg-palette-coffee-brown hover:bg-palette-warm-caramel text-palette-soft-cream text-xs font-bold transition-colors"
          >
            + إضافة مشروب جديد
          </Link>
          <Link
            href="/drinks"
            className="px-4 py-2 rounded-xl border border-border-default bg-surface-raised text-palette-dark-espresso text-xs font-bold"
          >
            معاينة قائمة المشروبات
          </Link>
        </>
      }
    >
      {notice && (
        <div
          className={`mb-5 p-3.5 rounded-xl text-xs font-semibold border ${
            notice.type === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          {notice.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Drinks List (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-palette-dark-espresso">
              المشروبات المسجلة ({filteredDrinks.length} / {drinks.length})
            </h2>
            <Link href="/admin/categories" className="text-xs font-semibold text-palette-coffee-brown hover:underline">
              إدارة أقسام المشروبات ({categories.length}) ←
            </Link>
          </div>

          {/* Search & Category Filter */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث بالاسم..."
              className="w-full px-3.5 py-2 rounded-xl border border-border-default bg-surface-raised text-xs"
            />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-border-default bg-surface-raised text-xs"
            >
              <option value="all">كل أقسام المشروبات ({categories.length})</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name_ar}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="p-8 text-center text-xs text-palette-roasted-brown">جاري التحميل...</div>
          ) : filteredDrinks.length === 0 ? (
            <div className="p-8 rounded-2xl bg-surface-raised border border-border-default text-center space-y-3">
              <p className="text-sm font-bold text-palette-dark-espresso">
                {drinks.length === 0 ? "لم تتم إضافة مشروبات بعد" : "لا توجد مشروبات مطابقة للفلتر"}
              </p>
              <Link
                href="/admin/products?newType=drinks"
                className="inline-block px-4 py-2 rounded-xl bg-palette-coffee-brown text-palette-soft-cream text-xs font-bold"
              >
                + إضافة مشروب جديد
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredDrinks.map((drink) => (
                <div
                  key={drink.id}
                  className="p-3.5 rounded-2xl bg-surface-raised border border-border-default flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-palette-warm-cream/50 shrink-0 border border-border-subtle">
                      <Image
                        src={drink.image_url}
                        alt={drink.name_ar}
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-sm font-bold text-palette-dark-espresso truncate">
                          {drink.name_ar}
                        </h3>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-palette-warm-cream text-palette-coffee-brown">
                          {catMap.get(drink.category_id) || "مشروب"}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            drink.is_published && drink.is_active !== false
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-gray-200 text-gray-700"
                          }`}
                        >
                          {drink.is_published ? "منشور" : "مسودة"}
                        </span>
                      </div>
                      <p className="text-xs text-palette-roasted-brown mt-0.5">
                        {(drink.product_variants || [])
                          .map((v) => formatPrice(Number(v.price)))
                          .join(" • ")}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Link
                      href={`/admin/products?edit=${encodeURIComponent(drink.id)}`}
                      className="px-3 py-1.5 rounded-lg bg-palette-coffee-brown hover:bg-palette-warm-caramel text-palette-soft-cream text-xs font-bold transition-colors"
                    >
                      تعديل
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleDrinkPublished(drink)}
                      className="px-2.5 py-1.5 rounded-lg bg-palette-warm-cream text-palette-dark-espresso text-xs font-bold cursor-pointer"
                    >
                      {drink.is_published ? "إخفاء" : "نشر"}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteDrink(drink)}
                      className="px-2.5 py-1.5 rounded-lg text-red-700 hover:bg-red-50 text-xs font-bold cursor-pointer"
                    >
                      حذف
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Configurable Drink Add-ons / Extras (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-5 rounded-2xl bg-surface-raised border border-border-default shadow-warm-xs space-y-4">
            <div>
              <h2 className="text-base font-bold text-palette-dark-espresso">
                إضافات المشروبات (Extras)
              </h2>
              <p className="text-xs text-palette-roasted-brown mt-0.5">
                مثل: شوت إسبريسو إضافي، حليب إضافي، سيروب فانيليا أو كراميل.
              </p>
            </div>

            <form onSubmit={handleCreateAddon} className="space-y-3 pt-2 border-t border-border-subtle">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold mb-1">اسم الإضافة (عربي) *</label>
                  <input
                    required
                    value={nameAr}
                    onChange={(e) => setNameAr(e.target.value)}
                    placeholder="شوت إسبريسو إضافي"
                    className="w-full px-3 py-2 rounded-xl border border-border-default bg-surface-base text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1">الاسم (إنجليزي) *</label>
                  <input
                    required
                    dir="ltr"
                    value={nameEn}
                    onChange={(e) => setNameEn(e.target.value)}
                    placeholder="Extra Espresso Shot"
                    className="w-full px-3 py-2 rounded-xl border border-border-default bg-surface-base text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold mb-1">السعر (ج.م) *</label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.5"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-border-default bg-surface-base text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1">تُطبَّق على</label>
                  <select
                    value={productId}
                    onChange={(e) => setProductId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-border-default bg-surface-base text-xs"
                  >
                    <option value="">كل المشروبات (عام)</option>
                    {drinks.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name_ar}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-xl bg-palette-coffee-brown hover:bg-palette-warm-caramel text-palette-soft-cream font-bold text-xs cursor-pointer disabled:opacity-50"
              >
                {saving ? "جاري الإضافة..." : "+ حفظ الإضافة"}
              </button>
            </form>

            {/* Existing Add-ons List */}
            <div className="space-y-2 pt-3 border-t border-border-subtle">
              {addons.length === 0 ? (
                <p className="text-xs text-palette-roasted-brown text-center py-2">
                  لا توجد إضافات مسجلة حالياً.
                </p>
              ) : (
                addons.map((addon) => (
                  <div
                    key={addon.id}
                    className="p-3 rounded-xl bg-surface-base border border-border-subtle flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-xs font-bold text-palette-dark-espresso">
                        {addon.name_ar}{" "}
                        <span className="text-palette-coffee-brown">
                          (+{formatPrice(Number(addon.price))})
                        </span>
                      </p>
                      <p className="text-[10px] text-palette-roasted-brown">
                        {addon.name_en} • {addon.product_id ? "لمشروب محدد" : "عام لكل المشروبات"}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleAddon(addon)}
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                          addon.is_available
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-gray-200 text-gray-700"
                        }`}
                      >
                        {addon.is_available ? "متاح" : "موقوف"}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteAddon(addon.id)}
                        className="px-2 py-1 rounded-lg text-[10px] font-bold text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        حذف
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
