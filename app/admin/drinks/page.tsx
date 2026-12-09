"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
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

interface DrinkProductRow {
  id: string;
  slug: string;
  name_ar: string;
  name_en: string;
  product_type: string;
  is_published: boolean;
  is_active: boolean;
  temperature_options?: string[];
  product_variants?: Array<{ id: string; label_ar: string; price: number; is_available: boolean }>;
}

export default function AdminDrinksPage() {
  const [addons, setAddons] = useState<AddonRow[]>([]);
  const [drinks, setDrinks] = useState<DrinkProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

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
      setDrinks(allProds.filter((p) => isDrinkProductType(p.product_type)));
    } catch {
      setNotice({ type: "err", text: "فشل تحميل بيانات المشروبات والإضافات." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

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
      subtitle="إدارة مشروبات البار (الساخنة والباردة) والإضافات الاختيارية مثل شوت إسبريسو أو سيروب أو حليب إضافي."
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
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-palette-dark-espresso">
              المشروبات المسجلة ({drinks.length})
            </h2>
            <Link href="/admin/categories" className="text-xs font-semibold text-palette-coffee-brown hover:underline">
              إدارة تصنيفات المشروبات ←
            </Link>
          </div>

          {loading ? (
            <div className="p-8 text-center text-xs text-palette-roasted-brown">جاري التحميل...</div>
          ) : drinks.length === 0 ? (
            <div className="p-8 rounded-2xl bg-surface-raised border border-border-default text-center space-y-3">
              <p className="text-sm font-bold text-palette-dark-espresso">لم تتم إضافة مشروبات بعد</p>
              <p className="text-xs text-palette-roasted-brown">
                أنشئ تصنيفاً للمشروبات أولاً من قسم التصنيفات ثم أضف مشروباتك بأحجامها وأسعارها.
              </p>
              <Link
                href="/admin/products?newType=drinks"
                className="inline-block px-4 py-2 rounded-xl bg-palette-coffee-brown text-palette-soft-cream text-xs font-bold"
              >
                + إنشاء أول مشروب
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {drinks.map((drink) => (
                <div
                  key={drink.id}
                  className="p-4 rounded-2xl bg-surface-raised border border-border-default flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-palette-dark-espresso">{drink.name_ar}</h3>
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
                        .map((v) => `${v.label_ar}: ${formatPrice(Number(v.price))}`)
                        .join(" • ")}
                    </p>
                  </div>
                  <Link
                    href="/admin/products"
                    className="px-3 py-1.5 rounded-lg bg-palette-warm-cream text-palette-dark-espresso text-xs font-bold shrink-0 text-center"
                  >
                    تعديل من المنتجات
                  </Link>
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
