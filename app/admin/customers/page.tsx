"use client";

import React, { useCallback, useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";

interface CustomerListRow {
  id: string;
  fullName: string;
  maskedPhone: string;
  registeredAt: string | null;
  registrationSource: string | null;
  marketingConsent: boolean;
  createdAt: string;
  welcomeCoupon: { code: string; status: string; expiresAt: string } | null;
  orderCount: number;
  activePushDevices: number;
}

interface CustomerDetail {
  id: string;
  full_name: string;
  phone: string;
  default_address: string | null;
  registered_at: string | null;
  registration_source: string | null;
  marketing_consent: boolean;
  marketing_consent_at: string | null;
  created_at: string;
}

const COUPON_STATUS_AR: Record<string, { label: string; cls: string }> = {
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

export default function AdminCustomersPage() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState(() => {
    if (typeof window === "undefined") return "all";
    const f = new URLSearchParams(window.location.search).get("filter");
    return f === "registered" || f === "order_only" ? f : "all";
  });
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<CustomerListRow[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [detail, setDetail] = useState<{
    customer: CustomerDetail;
    coupons: Array<{ id: string; code: string; status: string; expires_at: string; discount_value: number }>;
    orders: Array<{ id: string; order_number: string; status: string; subtotal: number; created_at: string }>;
    pushDevices: Array<{
      id: string;
      platform: string | null;
      browser: string | null;
      device_label: string | null;
      status: string;
      last_success_at: string | null;
      created_at: string;
    }>;
  } | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        pageSize: "20",
        filter,
      });
      if (search.trim()) qs.set("search", search.trim());

      const res = await fetch(`/api/admin/customers?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "تعذّر تحميل العملاء.");
      setRows(data.customers || []);
      setTotal(data.pagination?.total ?? 0);
      setTotalPages(data.pagination?.totalPages ?? 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ غير متوقع.");
    } finally {
      setLoading(false);
    }
  }, [page, filter, search]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadCustomers(), 250);
    return () => window.clearTimeout(t);
  }, [loadCustomers]);

  const openDetail = async (id: string) => {
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/admin/customers/${encodeURIComponent(id)}`);
      const data = await res.json();
      if (res.ok && data?.success) {
        setDetail({
          customer: data.customer,
          coupons: data.coupons || [],
          orders: data.orders || [],
          pushDevices: data.pushDevices || [],
        });
      }
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <AdminShell
      title="إدارة العملاء"
      subtitle={`إجمالي العملاء المطابقين: ${total} — أرقام الهواتف مُقنّعة في القائمة وتُعرض كاملة فقط داخل تفاصيل العميل المصرّح بها.`}
    >
      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="ابحث بالاسم أو رقم الموبايل..."
          className="flex-1 px-4 py-2.5 rounded-xl bg-white border border-[#D8C1A7] text-sm text-[#2D1D13] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#765333]"
        />
        <select
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            setPage(1);
          }}
          className="px-4 py-2.5 rounded-xl bg-white border border-[#D8C1A7] text-sm text-[#2D1D13] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#765333]"
        >
          <option value="all">جميع العملاء</option>
          <option value="registered">المسجلون في نظام النمو</option>
          <option value="order_only">عملاء الطلبات السابقة فقط</option>
        </select>
      </div>

      {error && (
        <div className="p-4 mb-5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-[#D8C1A7] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm min-w-[680px]">
            <thead className="bg-[#F5E8DA]/70 text-[#2D1D13] text-xs font-bold border-b border-[#D8C1A7]">
              <tr>
                <th className="px-4 py-3.5">العميل</th>
                <th className="px-4 py-3.5">رقم الموبايل</th>
                <th className="px-4 py-3.5">تاريخ التسجيل</th>
                <th className="px-4 py-3.5">المصدر</th>
                <th className="px-4 py-3.5">حالة الكوبون</th>
                <th className="px-4 py-3.5">إشعارات العروض</th>
                <th className="px-4 py-3.5">الطلبات</th>
                <th className="px-4 py-3.5">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5E8DA]">
              {loading ? (
                <tr>
                  <td colSpan={8} className="p-10 text-center text-[#594536]">
                    جاري تحميل قائمة العملاء...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-10 text-center text-[#594536]">
                    لا يوجد عملاء مطابقون للبحث الحالي.
                  </td>
                </tr>
              ) : (
                rows.map((r) => {
                  const cpBadge = r.welcomeCoupon
                    ? COUPON_STATUS_AR[r.welcomeCoupon.status] || {
                        label: r.welcomeCoupon.status,
                        cls: "bg-stone-100 text-stone-700 border-stone-200",
                      }
                    : null;
                  return (
                    <tr key={r.id} className="hover:bg-[#FAF6F0]/70 transition-colors">
                      <td className="px-4 py-3.5 font-bold text-[#2D1D13]">{r.fullName}</td>
                      <td className="px-4 py-3.5 font-mono text-xs text-[#594536]" dir="ltr">
                        {r.maskedPhone}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#594536]">
                        {r.registeredAt ? fmtDate(r.registeredAt) : "غير مسجل"}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#594536]">
                        {r.registrationSource || "طلب سابق"}
                      </td>
                      <td className="px-4 py-3.5">
                        {cpBadge ? (
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold border ${cpBadge.cls}`}
                          >
                            {cpBadge.label}
                          </span>
                        ) : (
                          <span className="text-xs text-[#594536]/60">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {r.activePushDevices > 0 ? (
                          <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold border bg-emerald-50 text-emerald-800 border-emerald-200">
                            مفعّل ({r.activePushDevices})
                          </span>
                        ) : (
                          <span className="text-xs text-[#594536]/60">غير مفعّل</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-[#765333]">{r.orderCount}</td>
                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => void openDetail(r.id)}
                          className="text-xs font-bold text-[#2D1D13] hover:text-[#765333] underline cursor-pointer"
                        >
                          التفاصيل
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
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

      {/* Authorized Customer Detail Modal */}
      {(detail || detailLoading) && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDetail(null);
          }}
        >
          <div className="w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-2xl bg-[#FAF6F0] border border-[#D8C1A7] p-6 shadow-2xl space-y-5">
            {detailLoading && !detail ? (
              <p className="text-center py-8 text-sm text-[#594536]">جاري تحميل بيانات العميل...</p>
            ) : (
              detail && (
                <>
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#D8C1A7]">
                    <div>
                      <h3 className="text-xl font-extrabold text-[#2D1D13]">
                        {detail.customer.full_name}
                      </h3>
                      <p className="text-sm font-mono text-[#765333] mt-0.5" dir="ltr">
                        {detail.customer.phone}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDetail(null)}
                      className="px-3 py-1.5 rounded-lg border border-[#D8C1A7] text-xs font-bold text-[#2D1D13] hover:bg-[#F5E8DA] cursor-pointer"
                    >
                      إغلاق
                    </button>
                  </div>

                  <div className="space-y-2 text-sm">
                    <p className="text-[#594536]">
                      <strong className="text-[#2D1D13]">العنوان:</strong>{" "}
                      {detail.customer.default_address || "غير محدد"}
                    </p>
                    <p className="text-[#594536]">
                      <strong className="text-[#2D1D13]">تاريخ التسجيل:</strong>{" "}
                      {detail.customer.registered_at
                        ? fmtDate(detail.customer.registered_at)
                        : "غير مسجل بعد"}
                    </p>
                    <p className="text-[#594536]">
                      <strong className="text-[#2D1D13]">موافقة التسويق:</strong>{" "}
                      {detail.customer.marketing_consent ? "نعم (اختيارية)" : "لا"}
                    </p>
                  </div>

                  {/* Push Subscription Status inside Customer Detail */}
                  <div className="space-y-2">
                    <h4 className="text-sm font-bold text-[#2D1D13]">
                      إشعارات المتصفح (Push) —{" "}
                      {detail.pushDevices.filter((d) => d.status === "active").length > 0
                        ? `مفعّل (${detail.pushDevices.filter((d) => d.status === "active").length} جهاز نشط)`
                        : "غير مفعّل"}
                    </h4>
                    {detail.pushDevices.length === 0 ? (
                      <p className="text-xs text-[#594536] p-3 rounded-xl bg-white border border-[#D8C1A7]">
                        لم يُفعّل هذا العميل إشعارات المتصفح على أي جهاز بعد.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {detail.pushDevices.map((d) => (
                          <div
                            key={d.id}
                            className="p-3 rounded-xl bg-white border border-[#D8C1A7] flex items-center justify-between text-xs"
                          >
                            <span className="font-bold text-[#2D1D13]">
                              {d.device_label || `${d.browser || "Browser"} — ${d.platform || "unknown"}`}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full font-bold text-[11px] ${
                                d.status === "active"
                                  ? "bg-emerald-50 text-emerald-800"
                                  : "bg-stone-100 text-stone-600"
                              }`}
                            >
                              {d.status === "active" ? "نشط" : d.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {detail.coupons.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-sm font-bold text-[#2D1D13]">الكوبونات</h4>
                      {detail.coupons.map((c) => (
                        <div
                          key={c.id}
                          className="p-3 rounded-xl bg-white border border-[#D8C1A7] flex items-center justify-between text-xs"
                        >
                          <span className="font-mono font-bold text-[#2D1D13]" dir="ltr">
                            {c.code}
                          </span>
                          <span className="text-[#594536]">
                            {c.discount_value}% • حتى {fmtDate(c.expires_at)} •{" "}
                            {COUPON_STATUS_AR[c.status]?.label || c.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {detail.orders.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-sm font-bold text-[#2D1D13]">الطلبات ({detail.orders.length})</h4>
                      <div className="space-y-2">
                        {detail.orders.map((o) => (
                          <div
                            key={o.id}
                            className="p-3 rounded-xl bg-white border border-[#D8C1A7] flex items-center justify-between text-xs"
                          >
                            <span className="font-mono font-bold text-[#2D1D13]" dir="ltr">
                              {o.order_number}
                            </span>
                            <span className="text-[#594536]">
                              {fmtDate(o.created_at)} • {o.subtotal} ج.م
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )
            )}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
