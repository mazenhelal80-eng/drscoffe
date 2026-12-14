"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";

interface AdminCategory {
  id: string;
  slug: string;
  name_ar: string;
  name_en: string;
  description_ar: string | null;
  description_en: string | null;
  image_url: string | null;
  type: string;
  display_order: number;
  is_active: boolean;
  is_visible: boolean;
  product_count?: number;
}

const CATEGORY_TYPES = [
  { value: "beans", label: "حبوب قهوة / بن معبأ" },
  { value: "drinks", label: "مشروبات (عام)" },
  { value: "hot_drinks", label: "مشروبات ساخنة" },
  { value: "cold_drinks", label: "مشروبات مثلجة" },
  { value: "accessories", label: "إكسسوارات وأدوات" },
  { value: "general", label: "تصنيف عام" },
];

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Form modal state
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const [nameAr, setNameAr] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [slug, setSlug] = useState("");
  const [type, setType] = useState("beans");
  const [descriptionAr, setDescriptionAr] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [displayOrder, setDisplayOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);
  const [isVisible, setIsVisible] = useState(true);

  // Safe delete modal with reassignment
  const [deleteTarget, setDeleteTarget] = useState<AdminCategory | null>(null);
  const [reassignTo, setReassignTo] = useState("");

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/categories");
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "فشل تحميل التصنيفات.");
      setCategories(data.categories || []);
    } catch (err: unknown) {
      setNotice({ type: "err", text: err instanceof Error ? err.message : "خطأ غير متوقع." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const openNewForm = () => {
    setEditing(null);
    setNameAr("");
    setNameEn("");
    setSlug("");
    setType("beans");
    setDescriptionAr("");
    setImageUrl("");
    setDisplayOrder(String(categories.length));
    setIsActive(true);
    setIsVisible(true);
    setShowForm(true);
  };

  const openEditForm = (cat: AdminCategory) => {
    setEditing(cat);
    setNameAr(cat.name_ar);
    setNameEn(cat.name_en);
    setSlug(cat.slug);
    setType(cat.type);
    setDescriptionAr(cat.description_ar || "");
    setImageUrl(cat.image_url || "");
    setDisplayOrder(String(cat.display_order ?? 0));
    setIsActive(cat.is_active);
    setIsVisible(cat.is_visible !== false);
    setShowForm(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", "categories");
    try {
      const res = await fetch("/api/admin/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "فشل رفع الصورة.");
      setImageUrl(data.url);
    } catch (err: unknown) {
      setNotice({ type: "err", text: err instanceof Error ? err.message : "فشل رفع الصورة." });
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const payload = {
        id: editing?.id,
        name_ar: nameAr,
        name_en: nameEn,
        slug: slug || nameEn,
        type,
        description_ar: descriptionAr,
        image_url: imageUrl || null,
        display_order: Number(displayOrder) || 0,
        is_active: isActive,
        is_visible: isVisible,
      };
      const res = await fetch("/api/admin/categories", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "فشل حفظ التصنيف.");
      setNotice({ type: "ok", text: editing ? "تم تحديث التصنيف بنجاح." : "تم إنشاء التصنيف بنجاح." });
      setShowForm(false);
      await fetchCategories();
    } catch (err: unknown) {
      setNotice({ type: "err", text: err instanceof Error ? err.message : "فشل الحفظ." });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setNotice(null);
    try {
      const params = new URLSearchParams({ id: deleteTarget.id });
      if (reassignTo) params.set("reassignTo", reassignTo);
      const res = await fetch(`/api/admin/categories?${params.toString()}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "فشل حذف التصنيف.");
      setNotice({ type: "ok", text: data.message || "تم حذف التصنيف." });
      setDeleteTarget(null);
      setReassignTo("");
      await fetchCategories();
    } catch (err: unknown) {
      setNotice({ type: "err", text: err instanceof Error ? err.message : "فشل الحذف." });
    }
  };

  return (
    <AdminShell
      title="إدارة التصنيفات"
      subtitle="إنشاء وتنظيم تصنيفات القهوة والمشروبات والإكسسوارات بشكل ديناميكي."
      actions={
        <button
          type="button"
          onClick={openNewForm}
          data-testid="new-category-btn"
          className="px-4 py-2 rounded-xl bg-palette-coffee-brown hover:bg-palette-warm-caramel text-palette-soft-cream text-xs font-bold transition-colors cursor-pointer"
        >
          + إضافة تصنيف جديد
        </button>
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

      {loading ? (
        <div className="p-12 text-center text-sm text-palette-roasted-brown">جاري تحميل التصنيفات...</div>
      ) : categories.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-surface-raised border border-border-default text-sm text-palette-roasted-brown">
          لا توجد تصنيفات بعد.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="p-5 rounded-2xl bg-surface-raised border border-border-default shadow-warm-xs flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-palette-dark-espresso">{cat.name_ar}</h2>
                    <p className="text-xs text-palette-roasted-brown" dir="ltr">
                      {cat.name_en} ({cat.slug})
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      cat.is_active && cat.is_visible !== false
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-gray-200 text-gray-700"
                    }`}
                  >
                    {cat.is_active && cat.is_visible !== false ? "ظاهر ونشط" : "مخفي/معطل"}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  <span className="px-2 py-0.5 rounded-md bg-palette-warm-cream text-palette-coffee-brown font-semibold">
                    النوع: {CATEGORY_TYPES.find((t) => t.value === cat.type)?.label || cat.type}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-bg-secondary text-palette-dark-espresso font-semibold">
                    المنتجات: {cat.product_count ?? 0}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-bg-secondary text-palette-roasted-brown">
                    الترتيب: {cat.display_order}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-border-subtle">
                <Link
                  href={`/admin/products?category=${encodeURIComponent(cat.id)}`}
                  className="flex-1 py-2 px-3 rounded-xl bg-palette-coffee-brown hover:bg-palette-warm-caramel text-palette-soft-cream text-xs font-bold text-center transition-colors"
                >
                  عرض الأصناف ({cat.product_count ?? 0})
                </Link>
                <button
                  type="button"
                  onClick={() => openEditForm(cat)}
                  className="py-2 px-3 rounded-xl bg-palette-warm-cream hover:bg-palette-coffee-brown text-palette-dark-espresso hover:text-palette-soft-cream text-xs font-bold transition-colors cursor-pointer"
                >
                  تعديل
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteTarget(cat);
                    setReassignTo("");
                  }}
                  className="py-2 px-3 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold transition-colors cursor-pointer"
                >
                  حذف
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Category Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <form
            onSubmit={handleSave}
            className="bg-surface-raised rounded-2xl border border-border-default max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4 text-right"
          >
            <h2 className="text-lg font-bold text-palette-dark-espresso">
              {editing ? "تعديل التصنيف" : "إضافة تصنيف جديد"}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">الاسم بالعربية *</label>
                <input
                  required
                  value={nameAr}
                  onChange={(e) => setNameAr(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-border-default bg-surface-base text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">الاسم بالإنجليزية *</label>
                <input
                  required
                  dir="ltr"
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-border-default bg-surface-base text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">الرابط المختصر (Slug)</label>
                <input
                  dir="ltr"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="iced-coffee"
                  className="w-full px-3 py-2 rounded-xl border border-border-default bg-surface-base text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">نوع التصنيف</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-border-default bg-surface-base text-sm"
                >
                  {CATEGORY_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">وصف مختصر (اختياري)</label>
              <textarea
                rows={2}
                value={descriptionAr}
                onChange={(e) => setDescriptionAr(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-border-default bg-surface-base text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">صورة التصنيف (رابط أو رفع)</label>
                <input
                  dir="ltr"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-xl border border-border-default bg-surface-base text-xs mb-1.5"
                />
                <input type="file" accept="image/*" onChange={handleImageUpload} className="text-xs" />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">ترتيب العرض</label>
                <input
                  type="number"
                  value={displayOrder}
                  onChange={(e) => setDisplayOrder(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-border-default bg-surface-base text-sm"
                />
              </div>
            </div>

            <div className="flex items-center gap-6 pt-1 text-xs font-semibold">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
                <span>نشط</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={isVisible} onChange={(e) => setIsVisible(e.target.checked)} />
                <span>ظاهر في المتجر</span>
              </label>
            </div>

            <div className="flex items-center gap-2 pt-3 border-t border-border-subtle">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 py-2.5 px-4 rounded-xl bg-palette-coffee-brown hover:bg-palette-warm-caramel text-palette-soft-cream font-bold text-sm cursor-pointer disabled:opacity-50"
              >
                {saving ? "جاري الحفظ..." : "حفظ التصنيف"}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="py-2.5 px-4 rounded-xl border border-border-default text-xs font-semibold cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Safe Delete Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-surface-raised rounded-2xl border border-border-default max-w-md w-full p-6 shadow-2xl space-y-4 text-right">
            <h3 className="text-base font-bold text-palette-dark-espresso">
              تأكيد حذف التصنيف: {deleteTarget.name_ar}
            </h3>
            {(deleteTarget.product_count ?? 0) > 0 ? (
              <div className="space-y-3 text-xs text-palette-roasted-brown">
                <p>
                  يوجد <strong>{deleteTarget.product_count}</strong> منتج مرتبط بهذا التصنيف. لن يتم حذف أي منتجات أو طلبات سابقة — اختر التصنيف البديل لنقل المنتجات إليه:
                </p>
                <select
                  value={reassignTo}
                  onChange={(e) => setReassignTo(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-border-default bg-surface-base text-sm"
                >
                  <option value="">-- اختر تصنيفاً بديلاً --</option>
                  {categories
                    .filter((c) => c.id !== deleteTarget.id)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name_ar}
                      </option>
                    ))}
                </select>
              </div>
            ) : (
              <p className="text-xs text-palette-roasted-brown">
                لا توجد منتجات مرتبطة بهذا التصنيف. هل تريد حذفه نهائياً؟
              </p>
            )}
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={handleDelete}
                disabled={(deleteTarget.product_count ?? 0) > 0 && !reassignTo}
                className="flex-1 py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
              >
                تأكيد الحذف
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="py-2.5 px-4 rounded-xl border border-border-default text-xs font-semibold cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
