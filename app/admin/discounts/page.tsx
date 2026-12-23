"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import { AdminBanner, AdminConfirmDialog } from "@/components/admin/AdminUI";
import { isDiscountActiveAt } from "@/lib/services/pricing";
import type { CatalogDiscount } from "@/types/commerce";

interface SimpleOption {
  id: string;
  name_ar: string;
  product_variants?: Array<{ id: string; label_ar: string; variant_key: string }>;
}

export default function AdminDiscountsPage() {
  const [discounts, setDiscounts] = useState<CatalogDiscount[]>([]);
  const [products, setProducts] = useState<SimpleOption[]>([]);
  const [categories, setCategories] = useState<SimpleOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Form modal
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [displayLabel, setDisplayLabel] = useState("");
  const [discountType, setDiscountType] = useState<"percentage" | "fixed">("percentage");
  const [discountValue, setDiscountValue] = useState("10");
  const [scope, setScope] = useState<"global" | "category" | "product" | "variant">("product");
  const [categoryId, setCategoryId] = useState("");
  const [productId, setProductId] = useState("");
  const [variantId, setVariantId] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [priority, setPriority] = useState("10");
  const [isActive, setIsActive] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [dRes, pRes, cRes] = await Promise.all([
        fetch("/api/admin/discounts"),
        fetch("/api/admin/products"),
        fetch("/api/admin/categories"),
      ]);
      const [dData, pData, cData] = await Promise.all([dRes.json(), pRes.json(), cRes.json()]);
      if (!dRes.ok) throw new Error(dData.message || "فشل تحميل العروض.");
      setDiscounts(dData.discounts || []);
      setProducts(pData.products || []);
      setCategories(cData.categories || []);
    } catch (err: unknown) {
      setNotice({ type: "err", text: err instanceof Error ? err.message : "خطأ في التحميل." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectedProductVariants =
    products.find((p) => p.id === productId)?.product_variants || [];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/discounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          display_label: displayLabel,
          discount_type: discountType,
          discount_value: Number(discountValue),
          category_id: scope === "category" ? categoryId || null : null,
          product_id: scope === "product" || scope === "variant" ? productId || null : null,
          variant_id: scope === "variant" ? variantId || null : null,
          starts_at: startsAt || null,
          ends_at: endsAt || null,
          priority: Number(priority) || 0,
          is_active: isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "فشل إنشاء العرض.");
      setNotice({ type: "ok", text: "تم إنشاء العرض والخصم بنجاح." });
      setShowForm(false);
      setName("");
      setDisplayLabel("");
      await loadData();
    } catch (err: unknown) {
      setNotice({ type: "err", text: err instanceof Error ? err.message : "فشل الحفظ." });
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (disc: CatalogDiscount) => {
    setNotice(null);
    try {
      const res = await fetch("/api/admin/discounts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: disc.id, is_active: !disc.is_active }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "فشل تحديث حالة العرض.");
      setNotice({ type: "ok", text: "تم تحديث حالة العرض بنجاح." });
      await loadData();
    } catch (err: unknown) {
      setNotice({ type: "err", text: err instanceof Error ? err.message : "فشل التحديث." });
    }
  };

  const handleDelete = (id: string) => {
    setPendingDeleteId(id);
  };

  const confirmDeleteDiscount = async () => {
    if (!pendingDeleteId) return;
    setDeleting(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/discounts?id=${encodeURIComponent(pendingDeleteId)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "فشل حذف العرض.");
      setNotice({ type: "ok", text: "تم حذف العرض بنجاح." });
      setPendingDeleteId(null);
      await loadData();
    } catch (err: unknown) {
      setNotice({ type: "err", text: err instanceof Error ? err.message : "فشل الحذف." });
    } finally {
      setDeleting(false);
    }
  };

  const getStatusBadge = (d: CatalogDiscount) => {
    const now = new Date();
    if (!d.is_active) {
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-200 text-gray-700">معطل</span>;
    }
    if (d.ends_at && new Date(d.ends_at) < now) {
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700">منتهي</span>;
    }
    if (d.starts_at && new Date(d.starts_at) > now) {
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">مجدول</span>;
    }
    if (isDiscountActiveAt(d, now)) {
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">نشط الآن</span>;
    }
    return null;
  };

  return (
    <AdminShell
      title="الخصومات والعروض الترويجية"
      subtitle="إدارة الخصومات بالنسبة المئوية أو المبلغ الثابت مع التحكم بالتواريخ والأولوية (بدون تكديس الخصومات)."
      actions={
        <button
          type="button"
          onClick={() => setShowForm(true)}
          data-testid="new-discount-btn"
          className="px-4 py-2 rounded-xl bg-palette-coffee-brown hover:bg-palette-warm-caramel text-palette-soft-cream text-xs font-bold transition-colors cursor-pointer"
        >
          + إنشاء عرض جديد
        </button>
      }
    >
      {notice && (
        <div className="mb-5">
          <AdminBanner
            tone={notice.type === "ok" ? "success" : "error"}
            onDismiss={() => setNotice(null)}
          >
            {notice.text}
          </AdminBanner>
        </div>
      )}

      <AdminConfirmDialog
        open={Boolean(pendingDeleteId)}
        title="تأكيد حذف العرض التلقائي"
        description="هل تريد حذف هذا العرض التلقائي نهائياً؟ لن يتأثر أي طلب سابق تم إنشاؤه بالفعل."
        confirmLabel="حذف العرض"
        danger
        busy={deleting}
        onConfirm={() => void confirmDeleteDiscount()}
        onCancel={() => setPendingDeleteId(null)}
      />

      {/* Clear separation banner: Automatic Discounts vs Welcome Coupons */}
      <div className="mb-6 p-4 rounded-2xl bg-[#F5E8DA]/70 border border-[#D8C1A7] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5 text-xs sm:text-sm">
          <p className="font-bold text-[#2D1D13]">
            هذه الصفحة مخصصة للخصومات التلقائية على المنتجات والتصنيفات
          </p>
          <p className="text-[#594536] text-xs">
            كوبونات الترحيب (15%) محمية وتُدار بشكل منفصل ولا تُدمج مع الخصومات التلقائية (النظام
            يطبق الخصم الأفضل للعميل دائماً).
          </p>
        </div>
        <Link
          href="/admin/coupons"
          className="px-4 py-2 rounded-xl bg-[#2D1D13] hover:bg-[#765333] text-[#FAF6F0] text-xs font-bold transition-colors shrink-0 text-center"
        >
          فحص كوبونات الترحيب (15%) ←
        </Link>
      </div>

      {loading ? (
        <div className="p-12 text-center text-sm text-palette-roasted-brown">جاري التحميل...</div>
      ) : discounts.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-surface-raised border border-border-default space-y-2">
          <p className="text-sm font-bold text-palette-dark-espresso">لا توجد عروض أو خصومات حالياً</p>
          <p className="text-xs text-palette-roasted-brown">
            يمكنك إنشاء خصم بنسبة مئوية أو مبلغ ثابت على منتج أو وزن أو تصنيف محدد.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {discounts.map((d) => {
            const prodName = products.find((p) => p.id === d.product_id)?.name_ar;
            const catName = categories.find((c) => c.id === d.category_id)?.name_ar;

            return (
              <div
                key={d.id}
                className="p-5 rounded-2xl bg-surface-raised border border-border-default shadow-warm-xs flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-palette-dark-espresso">{d.name}</h2>
                      <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-palette-warm-caramel text-white">
                        {d.display_label}
                      </span>
                    </div>
                    {getStatusBadge(d)}
                  </div>

                  <div className="text-xs text-palette-roasted-brown space-y-1 pt-1">
                    <p>
                      القيمة:{" "}
                      <strong className="text-palette-dark-espresso">
                        {d.discount_type === "percentage"
                          ? `${d.discount_value}%`
                          : `${d.discount_value} ج.م`}
                      </strong>{" "}
                      • الأولوية: <strong>{d.priority}</strong>
                    </p>
                    <p>
                      النطاق:{" "}
                      <strong className="text-palette-coffee-brown">
                        {d.variant_id
                          ? `خيار محدد من ${prodName || "منتج"}`
                          : prodName
                          ? `المنتج: ${prodName}`
                          : catName
                          ? `التصنيف: ${catName}`
                          : "جميع المنتجات"}
                      </strong>
                    </p>
                    {(d.starts_at || d.ends_at) && (
                      <p className="text-[11px]">
                        الفترة: {d.starts_at ? new Date(d.starts_at).toLocaleString("ar-EG") : "فوراً"} ←{" "}
                        {d.ends_at ? new Date(d.ends_at).toLocaleString("ar-EG") : "مفتوح"}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-border-subtle">
                  <button
                    type="button"
                    onClick={() => toggleActive(d)}
                    className="flex-1 py-2 px-3 rounded-xl bg-palette-warm-cream hover:bg-palette-coffee-brown text-palette-dark-espresso hover:text-palette-soft-cream text-xs font-bold transition-colors cursor-pointer"
                  >
                    {d.is_active ? "إيقاف العرض" : "تفعيل العرض"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(d.id)}
                    className="py-2 px-3 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold cursor-pointer"
                  >
                    حذف
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Discount Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <form
            onSubmit={handleCreate}
            className="bg-surface-raised rounded-2xl border border-border-default max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4 text-right"
          >
            <h2 className="text-lg font-bold text-palette-dark-espresso">إنشاء خصم أو عرض جديد</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">اسم العرض الداخلي *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="عرض نهاية الأسبوع"
                  className="w-full px-3 py-2 rounded-xl border border-border-default bg-surface-base text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">شارة العرض للعميل *</label>
                <input
                  required
                  value={displayLabel}
                  onChange={(e) => setDisplayLabel(e.target.value)}
                  placeholder="خصم 10% أو وفر 25 ج.م"
                  className="w-full px-3 py-2 rounded-xl border border-border-default bg-surface-base text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">نوع الخصم</label>
                <select
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value as "percentage" | "fixed")}
                  className="w-full px-3 py-2 rounded-xl border border-border-default bg-surface-base text-sm"
                >
                  <option value="percentage">نسبة مئوية (%)</option>
                  <option value="fixed">مبلغ ثابت (ج.م)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">قيمة الخصم *</label>
                <input
                  required
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-border-default bg-surface-base text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">الأولوية</label>
                <input
                  type="number"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-border-default bg-surface-base text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">تطبيق الخصم على:</label>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value as typeof scope)}
                className="w-full px-3 py-2 rounded-xl border border-border-default bg-surface-base text-sm"
              >
                <option value="product">منتج محدد</option>
                <option value="variant">وزن / حجم محدد من منتج</option>
                <option value="category">تصنيف كامل</option>
                <option value="global">كل منتجات المتجر</option>
              </select>
            </div>

            {scope === "category" && (
              <div>
                <label className="block text-xs font-bold mb-1">اختر التصنيف</label>
                <select
                  required
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-border-default bg-surface-base text-sm"
                >
                  <option value="">-- اختر --</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name_ar}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {(scope === "product" || scope === "variant") && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold mb-1">اختر المنتج</label>
                  <select
                    required
                    value={productId}
                    onChange={(e) => {
                      setProductId(e.target.value);
                      setVariantId("");
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-border-default bg-surface-base text-sm"
                  >
                    <option value="">-- اختر --</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name_ar}
                      </option>
                    ))}
                  </select>
                </div>

                {scope === "variant" && selectedProductVariants.length > 0 && (
                  <div>
                    <label className="block text-xs font-bold mb-1">اختر الوزن / الحجم</label>
                    <select
                      required
                      value={variantId}
                      onChange={(e) => setVariantId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-border-default bg-surface-base text-sm"
                    >
                      <option value="">-- اختر --</option>
                      {selectedProductVariants.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.label_ar} ({v.variant_key})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">تاريخ البدء (اختياري)</label>
                <input
                  type="datetime-local"
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-border-default bg-surface-base text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">تاريخ الانتهاء (اختياري)</label>
                <input
                  type="datetime-local"
                  value={endsAt}
                  onChange={(e) => setEndsAt(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-border-default bg-surface-base text-xs"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              <span>تفعيل العرض مباشرة</span>
            </label>

            <div className="flex items-center gap-2 pt-3 border-t border-border-subtle">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 py-2.5 px-4 rounded-xl bg-palette-coffee-brown hover:bg-palette-warm-caramel text-palette-soft-cream font-bold text-sm cursor-pointer disabled:opacity-50"
              >
                {saving ? "جاري الحفظ..." : "حفظ العرض"}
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
    </AdminShell>
  );
}
