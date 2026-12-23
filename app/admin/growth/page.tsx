"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";

interface DailyPoint {
  date: string;
  visitors: number;
  sessions: number;
  pageViews: number;
  returningVisitors: number;
  registrations: number;
  orders: number;
  revenue: number;
}

interface GrowthIntelligenceResponse {
  success: boolean;
  schemaReady: boolean;
  range: string;
  rangeLabelAr: string;
  cairoFromDate: string;
  cairoToDate: string;
  timezone: string;
  lastUpdatedAt: string;
  deltas: {
    uniqueVisitors: number | null;
    sessions: number | null;
    pageViews: number | null;
    returningVisitors: number | null;
    periodRegistrations: number | null;
    periodOrders: number | null;
    periodRevenue: number | null;
  };
  traffic: {
    pageViews: number;
    sessions: number;
    totalVisits: number;
    uniqueVisitors: number;
    returningVisitors: number;
    newVisitors: number;
    welcomeShown: number;
    welcomeDismissed: number;
  };
  customers: {
    totalCustomers: number;
    totalRegistered: number;
    orderOnlyCustomers: number;
    periodRegistrations: number;
    prevPeriodRegistrations: number;
    uniqueOrderingCustomers: number;
    registeredWithOrders: number;
    registeredWithoutOrders: number;
    returningCustomers: number;
    pushEnabledCustomers: number;
    registeredWithoutPush: number;
    registeredVisitors: number;
    conversionRate: number;
    prevConversionRate: number;
  };
  orders: {
    periodOrders: number;
    prevPeriodOrders: number;
    periodRevenue: number;
    prevPeriodRevenue: number;
    allTimeOrders: number;
    allTimeRevenue: number;
    campaignAttributedOrders: number;
    campaignAttributedRevenue: number;
  };
  coupons: {
    issued: number;
    active: number;
    reserved: number;
    redeemed: number;
    expired: number;
    revoked: number;
  };
  marketing: {
    campaignsSent: number;
    activePushSubscriptions: number;
    queued: number;
    attempted: number;
    accepted: number;
    failed: number;
    clicked: number;
    closed: number;
    clickRate: number;
  };
  daily: DailyPoint[];
}

const PRESETS = [
  { key: "today", label: "اليوم" },
  { key: "yesterday", label: "أمس" },
  { key: "7d", label: "آخر 7 أيام" },
  { key: "30d", label: "آخر 30 يوماً" },
  { key: "this_month", label: "هذا الشهر" },
  { key: "custom", label: "فترة مخصصة" },
];

function formatMoney(n: number): string {
  return `${Math.round(n).toLocaleString("ar-EG")} ج.م`;
}

function DeltaBadge({ delta }: { delta: number | null }) {
  if (delta === null) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#F5E8DA] text-[#765333]">
        جديد
      </span>
    );
  }
  const positive = delta > 0;
  const zero = delta === 0;
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold ${
        zero
          ? "bg-stone-100 text-stone-600"
          : positive
          ? "bg-emerald-50 text-emerald-800"
          : "bg-red-50 text-red-700"
      }`}
      dir="ltr"
    >
      {positive ? `+${delta}%` : `${delta}%`}
    </span>
  );
}

export default function AdminGrowthPage() {
  const [range, setRange] = useState("30d");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [data, setData] = useState<GrowthIntelligenceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ range });
      if (range === "custom" && customFrom && customTo) {
        qs.set("from", customFrom);
        qs.set("to", customTo);
      }
      const res = await fetch(`/api/admin/analytics?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message || "تعذّر تحميل التحليلات.");
      setData(json as GrowthIntelligenceResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ غير متوقع.");
    } finally {
      setLoading(false);
    }
  }, [range, customFrom, customTo]);

  useEffect(() => {
    if (range === "custom" && (!customFrom || !customTo)) return;
    void fetchAnalytics();
  }, [fetchAnalytics, range, customFrom, customTo]);

  const dailySlice = (data?.daily || []).slice(-14);
  const maxTraffic = Math.max(
    1,
    ...dailySlice.flatMap((d) => [d.visitors, d.sessions, d.pageViews])
  );
  const maxConv = Math.max(
    1,
    ...dailySlice.flatMap((d) => [d.registrations, d.orders])
  );

  const newVisitorPct =
    data && data.traffic.uniqueVisitors > 0
      ? Math.round((data.traffic.newVisitors / data.traffic.uniqueVisitors) * 100)
      : 0;
  const returningVisitorPct =
    data && data.traffic.uniqueVisitors > 0 ? 100 - newVisitorPct : 0;

  return (
    <AdminShell
      title="تقارير الأداء"
      subtitle="مؤشرات الزوار، التحويل، الطلبات، وأداء الحملات بتوقيت القاهرة (Africa/Cairo)."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 bg-white p-1 rounded-xl border border-[#D8C1A7]">
            {PRESETS.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => setRange(p.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  range === p.key
                    ? "bg-[#2D1D13] text-[#FAF6F0]"
                    : "text-[#594536] hover:bg-[#F5E8DA]"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void fetchAnalytics()}
            className="px-3.5 py-2 rounded-xl bg-[#F5E8DA] hover:bg-[#D8C1A7] text-[#2D1D13] text-xs font-bold border border-[#D8C1A7] cursor-pointer"
          >
            تحديث
          </button>
        </div>
      }
    >
      {/* Custom Date Range Picker */}
      {range === "custom" && (
        <div className="mb-6 p-4 rounded-2xl bg-white border border-[#D8C1A7] flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs font-bold text-[#594536] mb-1">من تاريخ (القاهرة)</label>
            <input
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#D8C1A7] text-sm text-[#2D1D13]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#594536] mb-1">إلى تاريخ (القاهرة)</label>
            <input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#D8C1A7] text-sm text-[#2D1D13]"
            />
          </div>
          <button
            type="button"
            disabled={!customFrom || !customTo}
            onClick={() => void fetchAnalytics()}
            className="px-4 py-2 rounded-xl bg-[#2D1D13] text-[#FAF6F0] text-xs font-bold disabled:opacity-50 cursor-pointer"
          >
            تطبيق الفترة
          </button>
        </div>
      )}

      {loading && (
        <div className="p-12 text-center text-sm text-[#594536] bg-white rounded-2xl border border-[#D8C1A7]">
          جاري تحميل بيانات النمو والذكاء التجاري...
        </div>
      )}

      {!loading && error && (
        <div className="p-5 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-sm font-medium">
          {error}
        </div>
      )}

      {!loading && data && (
        <div className="space-y-8">
          {/* Period Metadata Bar (clean, no duplicate action clutter) */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-white border border-[#D8C1A7] text-xs text-[#594536]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="px-2.5 py-1 rounded-lg bg-[#F5E8DA] text-[#2D1D13] font-bold">
                الفترة: {data.rangeLabelAr}
              </span>
              <span dir="ltr" className="font-mono text-[#765333]">
                {data.cairoFromDate} → {data.cairoToDate} ({data.timezone})
              </span>
            </div>
            <span>
              آخر تحديث:{" "}
              <strong className="text-[#2D1D13]">
                {new Intl.DateTimeFormat("ar-EG", {
                  hour: "2-digit",
                  minute: "2-digit",
                  timeZone: "Africa/Cairo",
                }).format(new Date(data.lastUpdatedAt))}
              </strong>
            </span>
          </div>

          {/* A. Overview KPI Cards — every KPI has a verifiable proof / drill-down */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-white border border-[#D8C1A7] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#594536]">الزوار الفريدون</p>
                <DeltaBadge delta={data.deltas.uniqueVisitors} />
              </div>
              <p className="text-3xl font-black text-[#2D1D13]">
                {data.traffic.uniqueVisitors.toLocaleString("ar-EG")}
              </p>
              <p className="text-[11px] text-[#765333] font-semibold">
                {data.traffic.sessions} جلسة • {data.traffic.pageViews} مشاهدة صفحة
              </p>
            </div>

            <Link
              href="/admin/customers?filter=registered"
              className="p-5 rounded-2xl bg-white border border-[#D8C1A7] hover:border-[#765333] transition-colors space-y-2 block"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#594536]">العملاء المسجلون</p>
                <DeltaBadge delta={data.deltas.periodRegistrations} />
              </div>
              <p className="text-3xl font-black text-[#2D1D13]">
                {data.customers.totalRegistered.toLocaleString("ar-EG")}
              </p>
              <p className="text-[11px] text-[#765333] font-semibold">
                +{data.customers.periodRegistrations} جديد في الفترة • عرض السجل ←
              </p>
            </Link>

            <div className="p-5 rounded-2xl bg-white border border-[#D8C1A7] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#594536]">الزوار العائدون</p>
                <DeltaBadge delta={data.deltas.returningVisitors} />
              </div>
              <p className="text-3xl font-black text-[#2D1D13]">
                {data.traffic.returningVisitors.toLocaleString("ar-EG")}
              </p>
              <p className="text-[11px] text-[#765333] font-semibold">
                {returningVisitorPct}% من زوار الفترة • {data.traffic.newVisitors} زائر جديد
              </p>
            </div>

            <Link
              href="/admin/customers?filter=registered"
              className="p-5 rounded-2xl bg-white border border-[#D8C1A7] hover:border-[#765333] transition-colors space-y-2 block"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#594536]">معدل التحويل للتسجيل</p>
                <span className="text-[11px] text-[#594536]">
                  السابق: {data.customers.prevConversionRate}%
                </span>
              </div>
              <p className="text-3xl font-black text-[#2D1D13]">
                {data.customers.conversionRate}%
              </p>
              <p className="text-[11px] text-[#765333] font-semibold">
                {data.customers.registeredVisitors} زائر سجّل ÷ {data.traffic.uniqueVisitors} زائر فريد
              </p>
            </Link>

            <Link
              href="/admin/orders"
              className="p-5 rounded-2xl bg-white border border-[#D8C1A7] hover:border-[#765333] transition-colors space-y-2 block"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#594536]">طلبات الفترة (غير الملغاة)</p>
                <DeltaBadge delta={data.deltas.periodOrders} />
              </div>
              <p className="text-3xl font-black text-[#2D1D13]">
                {data.orders.periodOrders.toLocaleString("ar-EG")}
              </p>
              <p className="text-[11px] text-[#765333] font-semibold">
                الإجمالي الكلي: {data.orders.allTimeOrders} طلب • عرض الطلبات ←
              </p>
            </Link>

            <Link
              href="/admin/orders"
              className="p-5 rounded-2xl bg-white border border-[#D8C1A7] hover:border-[#765333] transition-colors space-y-2 block"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#594536]">إيرادات الفترة المؤكدة</p>
                <DeltaBadge delta={data.deltas.periodRevenue} />
              </div>
              <p className="text-2xl sm:text-3xl font-black text-[#2D1D13]">
                {formatMoney(data.orders.periodRevenue)}
              </p>
              <p className="text-[11px] text-[#765333] font-semibold">
                الإيراد التراكمي: {formatMoney(data.orders.allTimeRevenue)}
              </p>
            </Link>

            <Link
              href="/admin/notifications"
              className="p-5 rounded-2xl bg-white border border-[#D8C1A7] hover:border-[#765333] transition-colors space-y-2 block"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#594536]">مشتركو الإشعارات (Push)</p>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800">
                  نشط
                </span>
              </div>
              <p className="text-3xl font-black text-[#2D1D13]">
                {data.customers.pushEnabledCustomers.toLocaleString("ar-EG")}
              </p>
              <p className="text-[11px] text-[#765333] font-semibold">
                {data.marketing.activePushSubscriptions} جهاز نشط • عرض المشتركين ←
              </p>
            </Link>

            <Link
              href="/admin/campaigns"
              className="p-5 rounded-2xl bg-white border border-[#D8C1A7] hover:border-[#765333] transition-colors space-y-2 block"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#594536]">معدل النقر على الحملات</p>
                <span className="text-[11px] font-bold text-[#765333]">
                  {data.marketing.campaignsSent} حملة
                </span>
              </div>
              <p className="text-3xl font-black text-[#2D1D13]">
                {data.marketing.clickRate}%
              </p>
              <p className="text-[11px] text-[#765333] font-semibold">
                {data.marketing.clicked} نقرة ÷ {data.marketing.accepted} إشعار مقبول ←
              </p>
            </Link>
          </section>

          {/* B. Traffic Intelligence Charts */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl bg-white border border-[#D8C1A7] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-[#2D1D13]">تحليل حركة الزوار والجلسات</h2>
                  <p className="text-xs text-[#594536]">آخر 14 يوماً داخل الفترة المختارة (توقيت القاهرة)</p>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-semibold">
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#2D1D13]" /> زوار فريدون
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#B99A79]" /> جلسات
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#D8C1A7]" /> مشاهدات
                  </span>
                </div>
              </div>

              {dailySlice.length === 0 ? (
                <p className="text-sm text-[#594536] py-10 text-center bg-[#FAF6F0] rounded-xl">
                  لا توجد بيانات حركة في هذه الفترة بعد.
                </p>
              ) : (
                <div className="space-y-2.5 overflow-x-auto">
                  <div className="min-w-[420px] space-y-2">
                    {dailySlice.map((d) => (
                      <div key={d.date} className="grid grid-cols-12 items-center gap-2 text-xs">
                        <span className="col-span-3 font-mono text-[#594536]" dir="ltr">
                          {d.date}
                        </span>
                        <div className="col-span-6 space-y-1">
                          <div className="h-2 rounded-full bg-[#FAF6F0] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#D8C1A7]"
                              style={{ width: `${d.pageViews > 0 ? Math.max(4, (d.pageViews / maxTraffic) * 100) : 0}%` }}
                            />
                          </div>
                          <div className="h-2 rounded-full bg-[#FAF6F0] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#B99A79]"
                              style={{ width: `${d.sessions > 0 ? Math.max(4, (d.sessions / maxTraffic) * 100) : 0}%` }}
                            />
                          </div>
                          <div className="h-2 rounded-full bg-[#FAF6F0] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#2D1D13]"
                              style={{ width: `${d.visitors > 0 ? Math.max(4, (d.visitors / maxTraffic) * 100) : 0}%` }}
                            />
                          </div>
                        </div>
                        <span className="col-span-3 text-left font-semibold text-[#2D1D13] text-[11px]">
                          {d.visitors} ز / {d.sessions} ج / {d.pageViews} م
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* New vs Returning split bar */}
              <div className="pt-3 border-t border-[#F5E8DA] space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-[#594536]">
                  <span>الزوار الجدد: {data.traffic.newVisitors} ({newVisitorPct}%)</span>
                  <span>الزوار العائدون: {data.traffic.returningVisitors} ({returningVisitorPct}%)</span>
                </div>
                <div className="h-3 rounded-full bg-[#F5E8DA] overflow-hidden flex">
                  <div
                    className="h-full bg-[#2D1D13]"
                    style={{ width: `${newVisitorPct}%` }}
                  />
                  <div
                    className="h-full bg-[#B99A79]"
                    style={{ width: `${returningVisitorPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Registrations & Orders Trend */}
            <div className="p-6 rounded-2xl bg-white border border-[#D8C1A7] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-[#2D1D13]">اتجاه التسجيلات والطلبات اليومية</h2>
                  <p className="text-xs text-[#594536]">مقارنة التسجيلات الفعلية مع الطلبات المؤكدة</p>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-semibold">
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#765333]" /> تسجيلات
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-700" /> طلبات
                  </span>
                </div>
              </div>

              {dailySlice.length === 0 ? (
                <p className="text-sm text-[#594536] py-10 text-center bg-[#FAF6F0] rounded-xl">
                  لا توجد تسجيلات أو طلبات في هذه الفترة بعد.
                </p>
              ) : (
                <div className="space-y-2.5 overflow-x-auto">
                  <div className="min-w-[420px] space-y-2">
                    {dailySlice.map((d) => (
                      <div key={d.date} className="grid grid-cols-12 items-center gap-2 text-xs">
                        <span className="col-span-3 font-mono text-[#594536]" dir="ltr">
                          {d.date}
                        </span>
                        <div className="col-span-6 space-y-1">
                          <div className="h-2.5 rounded-full bg-[#FAF6F0] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#765333]"
                              style={{
                                width: `${d.registrations > 0 ? Math.max(5, (d.registrations / maxConv) * 100) : 0}%`,
                              }}
                            />
                          </div>
                          <div className="h-2.5 rounded-full bg-[#FAF6F0] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-emerald-700"
                              style={{
                                width: `${d.orders > 0 ? Math.max(5, (d.orders / maxConv) * 100) : 0}%`,
                              }}
                            />
                          </div>
                        </div>
                        <span className="col-span-3 text-left font-semibold text-[#2D1D13] text-[11px]">
                          {d.registrations} ت / {d.orders} ط
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-[#F5E8DA] flex flex-wrap items-center justify-between text-xs text-[#594536]">
                <span>ظهور دعوة الترحيب: <strong className="text-[#2D1D13]">{data.traffic.welcomeShown}</strong></span>
                <span>إغلاق الدعوة: <strong className="text-[#2D1D13]">{data.traffic.welcomeDismissed}</strong></span>
              </div>
            </div>
          </section>

          {/* C. Customer Insights & D. Marketing Performance */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Customer Insights */}
            <div className="p-6 rounded-2xl bg-white border border-[#D8C1A7] space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#2D1D13]">تحليل قاعدة العملاء (من السجل الفعلي)</h2>
                <Link href="/admin/customers" className="text-xs font-bold text-[#765333] hover:underline">
                  إدارة العملاء ←
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
                <Link href="/admin/customers?filter=registered" className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#D8C1A7]/70 hover:border-[#765333] block">
                  <span className="text-xs text-[#594536] block">إجمالي المسجلين</span>
                  <strong className="text-xl text-[#2D1D13]">{data.customers.totalRegistered}</strong>
                </Link>
                <Link href="/admin/orders" className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#D8C1A7]/70 hover:border-[#765333] block">
                  <span className="text-xs text-[#594536] block">عملاء لديهم طلبات</span>
                  <strong className="text-xl text-[#2D1D13]">{data.customers.uniqueOrderingCustomers}</strong>
                </Link>
                <Link href="/admin/customers?filter=registered" className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 hover:border-amber-400 block">
                  <span className="text-xs text-amber-900 block">مسجلون بدون طلبات</span>
                  <strong className="text-xl text-amber-950">{data.customers.registeredWithoutOrders}</strong>
                </Link>
                <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#D8C1A7]/70">
                  <span className="text-xs text-[#594536] block">عملاء عائدون</span>
                  <strong className="text-xl text-[#2D1D13]">{data.customers.returningCustomers}</strong>
                </div>
                <Link href="/admin/notifications" className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 hover:border-emerald-400 block">
                  <span className="text-xs text-emerald-800 block">مفعّلو الإشعارات</span>
                  <strong className="text-xl text-emerald-950">{data.customers.pushEnabledCustomers}</strong>
                </Link>
                <Link href="/admin/campaigns?new=1" className="p-3.5 rounded-xl bg-stone-100 border border-stone-200 hover:border-stone-400 block">
                  <span className="text-xs text-stone-700 block">مسجلون بدون Push</span>
                  <strong className="text-xl text-stone-900">{data.customers.registeredWithoutPush}</strong>
                </Link>
              </div>
            </div>

            {/* Marketing & Push Performance */}
            <div className="p-6 rounded-2xl bg-white border border-[#D8C1A7] space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#2D1D13]">أداء الحملات والإشعارات (مؤكد)</h2>
                <Link href="/admin/campaigns" className="text-xs font-bold text-[#765333] hover:underline">
                  مركز الحملات ←
                </Link>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
                <Link href="/admin/campaigns" className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#D8C1A7]/70 hover:border-[#765333] block">
                  <span className="text-xs text-[#594536] block">حملات أُرسلت</span>
                  <strong className="text-xl text-[#2D1D13]">{data.marketing.campaignsSent}</strong>
                </Link>
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                  <span className="text-xs text-emerald-800 block">مقبول من Push Service</span>
                  <strong className="text-xl text-emerald-950">{data.marketing.accepted}</strong>
                </div>
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200">
                  <span className="text-xs text-red-700 block">محاولات فاشلة</span>
                  <strong className="text-xl text-red-900">{data.marketing.failed}</strong>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F5E8DA] border border-[#B99A79]">
                  <span className="text-xs text-[#594536] block">النقرات المؤكدة</span>
                  <strong className="text-xl text-[#2D1D13]">{data.marketing.clicked}</strong>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#D8C1A7]/70">
                  <span className="text-xs text-[#594536] block">طلبات منسوبة للحملات</span>
                  <strong className="text-xl text-[#2D1D13]">{data.orders.campaignAttributedOrders}</strong>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#D8C1A7]/70">
                  <span className="text-xs text-[#594536] block">إيراد منسوب للحملات</span>
                  <strong className="text-base text-[#765333]">{formatMoney(data.orders.campaignAttributedRevenue)}</strong>
                </div>
              </div>

              <p className="text-[11px] text-[#594536] leading-relaxed">
                <strong>ملاحظة دقة القياس:</strong> «مقبول من Push Service» يعني قبول مزود المتصفح للإرسال ولا يثبت وحده قراءة العميل للإشعار. الطلبات المنسوبة تُحتسب فقط عبر كوكي إسناد موقّع (HttpOnly) يُنشأ عند النقر الفعلي على الإشعار خلال نافذة 7 أيام.
              </p>
            </div>
          </section>

          {/* KPI Definitions Reference */}
          <section className="p-5 rounded-2xl bg-[#F5E8DA]/60 border border-[#D8C1A7] text-xs text-[#594536] leading-relaxed space-y-1.5">
            <p className="font-bold text-[#2D1D13]">دليل تعريف المؤشرات القياسية (Africa/Cairo):</p>
            <p>
              <strong>الزوار الفريدون:</strong> معرّفات المتصفح المجهولة (<code>drs_vid</code>) خلال الفترة مع استبعاد Bots وصفحات الإدارة وAPI (لا تعني بالضرورة شخصاً فريداً عند حذف الكوكيز أو تغيير الجهاز).{" "}
              <strong>الجلسات:</strong> معرّفات الجلسات (<code>drs_sid</code>) بمهلة 30 دقيقة.{" "}
              <strong>معدل التحويل:</strong> الزوار الذين أكملوا التسجيل في الفترة ÷ الزوار الفريدون في نفس الفترة (بحد أقصى 100%).{" "}
              <strong>معدل النقر:</strong> النقرات الموقّعة ÷ الإشعارات المقبولة من مزود الإشعارات.
            </p>
          </section>
        </div>
      )}
    </AdminShell>
  );
}
