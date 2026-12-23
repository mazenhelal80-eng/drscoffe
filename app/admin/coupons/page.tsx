"use client";

import React, { useCallback, useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import { AdminBanner } from "@/components/admin/AdminUI";

interface CouponRow {
  id: string;
  code: string;
  kind: string;
  discountType: string;
  discountValue: number;
  status: string;
  issuedAt: string;
  expiresAt: string;
  redeemedAt: string | null;
  customer: { fullName: string; maskedPhone: string } | null;
  linkedOrder: { orderNumber: string; status: string } | null;
}

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  issued: { label: "متاح", cls: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  reserved: { label: "محجوز", cls: "bg-amber-50 text-amber-800 border-amber-200" },
  redeemed: { label: "مستخدم", cls: "bg-[#F5E8DA] text-[#2D1D13] border-[#B99A79]" },
  expired: { label: "منتهي", cls: "bg-stone-100 text-stone-700 border-stone-200" },
  revoked: { label: "ملغى", cls: "bg-red-50 text-red-700 border-red-200" },
};

function fmtDate(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("ar-EG", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export default function AdminCouponsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(() => {
    if (typeof window === "undefined") return "all";
    const s = new URLSearchParams(window.location.search).get("status");
    return s && ["issued", "reserved", "redeemed", "expired", "revoked"].includes(s) ? s : "all";
  });
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<CouponRow[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCoupons = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        pageSize: "20",
        status,
      });
      if (search.trim()) qs.set("search", search.trim());

      const res = await fetch(`/api/admin/coupons?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "تعذّر تحميل الكوبونات.");
      setRows(data.coupons || []);
      setTotal(data.pagination?.total ?? 0);
      setTotalPages(data.pagination?.totalPages ?? 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ غير متوقع.");
    } finally {
      setLoading(false);
    }
  }, [page, status, search]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadCoupons(), 250);
    return () => window.clearTimeout(t);
  }, [loadCoupons]);

  return (
    <AdminShell
      title="فحص الكوبونات الترحيبية"
      subtitle={`إجمالي الكوبونات المطابقة: ${total} — متابعة الإصدار والحجز والاستخدام والانتهاء لكل عميل.`}
    >
      <div className="mb-5">
        <AdminBanner tone="info">
          <strong>كوبونات الترحيب (15%):</strong> تُصدر تلقائياً مرة واحدة لكل عميل يسجّل بياناته
          (صالحة لمدة 30 يوماً، للاستخدام مرة واحدة فقط ولا تتكدس مع العروض التلقائية).
        </AdminBanner>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="ابحث بكود الكوبون (DRS-...)..."
          dir="ltr"
          className="flex-1 px-4 py-2.5 rounded-xl bg-white border border-[#D8C1A7] text-sm font-mono text-[#2D1D13] text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#765333]"
        />
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="px-4 py-2.5 rounded-xl bg-white border border-[#D8C1A7] text-sm text-[#2D1D13] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#765333]"
        >
          <option value="all">جميع الحالات</option>
          <option value="issued">متاح</option>
          <option value="reserved">محجوز</option>
          <option value="redeemed">مستخدم</option>
          <option value="expired">منتهي</option>
          <option value="revoked">ملغى</option>
        </select>
      </div>

      {error && (
        <div className="p-4 mb-5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-[#D8C1A7] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm min-w-[700px]">
            <thead className="bg-[#F5E8DA]/70 text-[#2D1D13] text-xs font-bold border-b border-[#D8C1A7]">
              <tr>
                <th className="px-4 py-3.5">الكود</th>
                <th className="px-4 py-3.5">العميل</th>
                <th className="px-4 py-3.5">الخصم</th>
                <th className="px-4 py-3.5">الإصدار</th>
                <th className="px-4 py-3.5">الانتهاء</th>
                <th className="px-4 py-3.5">الحالة</th>
                <th className="px-4 py-3.5">الطلب المرتبط</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5E8DA]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-10 text-center text-[#594536]">
                    جاري تحميل الكوبونات...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-10 text-center text-[#594536]">
                    لا توجد كوبونات مطابقة للبحث الحالي.
                  </td>
                </tr>
              ) : (
                rows.map((cp) => {
                  const badge = STATUS_BADGE[cp.status] || {
                    label: cp.status,
                    cls: "bg-stone-100 text-stone-700 border-stone-200",
                  };
                  return (
                    <tr key={cp.id} className="hover:bg-[#FAF6F0]/70 transition-colors">
                      <td className="px-4 py-3.5 font-mono font-bold text-[#2D1D13]" dir="ltr">
                        {cp.code}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-[#2D1D13] text-xs">
                          {cp.customer?.fullName || "—"}
                        </div>
                        <div className="font-mono text-[11px] text-[#594536]" dir="ltr">
                          {cp.customer?.maskedPhone || ""}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-bold text-[#765333]">
                        {cp.discountType === "percentage"
                          ? `${cp.discountValue}%`
                          : `${cp.discountValue} ج.م`}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#594536]">{fmtDate(cp.issuedAt)}</td>
                      <td className="px-4 py-3.5 text-xs text-[#594536]">{fmtDate(cp.expiresAt)}</td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold border ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-[#594536]" dir="ltr">
                        {cp.linkedOrder?.orderNumber || "—"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-[#F5E8DA] text-xs text-[#594536]">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-lg border border-[#D8C1A7] disabled:opacity-40 cursor-pointer"
            >
              السابق
            </button>
            <span>
              صفحة {page} من {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 rounded-lg border border-[#D8C1A7] disabled:opacity-40 cursor-pointer"
            >
              التالي
            </button>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
