"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";

interface SubscriberRow {
  customerId: string;
  fullName: string;
  maskedPhone: string;
  activeDevices: number;
  inactiveDevices: number;
  subscriptionStatus: "active" | "invalid" | "inactive";
  subscribedAt: string;
  lastAcceptedAt: string | null;
  lastFailureAt: string | null;
  lastFailureCategory: string | null;
  lastFailureArabic: string | null;
}

interface SubscriberDetailData {
  customer: {
    id: string;
    fullName: string;
    maskedPhone: string;
    registeredAt: string | null;
    marketingConsent: boolean;
  };
  devices: Array<{
    id: string;
    platform: string | null;
    browser: string | null;
    deviceLabel: string | null;
    status: string;
    failureCount: number;
    lastSuccessAt: string | null;
    lastFailureAt: string | null;
    lastFailureCategory: string | null;
    lastFailureArabic: string | null;
    createdAt: string;
  }>;
  history: Array<{
    deliveryId: string;
    notificationId: string;
    subscriptionId: string;
    title: string;
    targetUrl: string;
    notificationType: string;
    status: string;
    httpStatus: number | null;
    errorCategory: string | null;
    arabicExplanation: string | null;
    retryable: boolean;
    createdAt: string;
    acceptedAt: string | null;
    clickedAt: string | null;
  }>;
}

interface DeliveryDiagnostic {
  id?: string;
  deliveryId?: string;
  platform?: string | null;
  browser?: string | null;
  status: string;
  httpStatus: number | null;
  errorCategory?: string | null;
  errorCode?: string | null;
  arabicExplanation: string | null;
  retryable: boolean;
  subscriptionDeactivated?: boolean;
}

interface RecentNotif {
  id: string;
  notification_type: string;
  title: string;
  target_url: string;
  status: string;
  total_targets: number;
  accepted_count: number;
  failed_count: number;
  created_at: string;
  deliveries?: DeliveryDiagnostic[];
}

const TARGET_DESTINATIONS = [
  { value: "/", label: "الصفحة الرئيسية (/)" },
  { value: "/shop", label: "المتجر والبن (/shop)" },
  { value: "/drinks", label: "المشروبات (/drinks)" },
  { value: "/register", label: "التسجيل والخصم (/register)" },
  { value: "/notifications", label: "إعدادات الإشعارات (/notifications)" },
];

function fmtDate(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("ar-EG", {
      timeZone: "Africa/Cairo",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 16);
  }
}

export default function AdminNotificationsPage() {
  // Operational summary & recent send log
  const [configured, setConfigured] = useState(true);
  const [recentNotifications, setRecentNotifications] = useState<RecentNotif[]>([]);
  const [summary, setSummary] = useState({
    activeSubscriberCustomers: 0,
    activeDevices: 0,
    inactiveOrInvalidCustomers: 0,
  });

  // Subscribers list state
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"active" | "inactive" | "all">("active");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [subscribers, setSubscribers] = useState<SubscriberRow[]>([]);
  const [loadingSubs, setLoadingSubs] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Selected subscriber detail drawer
  const [detail, setDetail] = useState<SubscriberDetailData | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Composer & explicit confirmation test sender
  const [targetCustomerId, setTargetCustomerId] = useState("");
  const [targetCustomerLabel, setTargetCustomerLabel] = useState("");
  const [targetDeviceId, setTargetDeviceId] = useState<string>("");
  const [title, setTitle] = useState("إشعار تجريبي من Doctor's Coffee ☕");
  const [body, setBody] = useState("أهلاً بك! نختبر وصول إشعارات المتصفح مباشرة إلى جهازك.");
  const [targetUrl, setTargetUrl] = useState("/shop");
  const [confirmSend, setConfirmSend] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<{
    tone: "success" | "error";
    text: string;
    devices?: DeliveryDiagnostic[];
  } | null>(null);

  const loadSubscribers = useCallback(async () => {
    setLoadingSubs(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        status: statusFilter,
        page: String(page),
        pageSize: "20",
      });
      if (search.trim()) qs.set("search", search.trim());

      const [subsRes, statsRes] = await Promise.all([
        fetch(`/api/admin/push/subscribers?${qs.toString()}`, { cache: "no-store" }),
        fetch("/api/admin/push/stats", { cache: "no-store" }),
      ]);
      const subsJson = await subsRes.json();
      const statsJson = await statsRes.json();

      if (!subsRes.ok) throw new Error(subsJson?.message || "تعذّر تحميل المشتركين.");
      setSubscribers(subsJson.subscribers || []);
      setTotalPages(subsJson.pagination?.totalPages ?? 1);
      if (subsJson.summary) setSummary(subsJson.summary);

      if (statsRes.ok && statsJson?.success) {
        setConfigured(Boolean(statsJson.configured));
        setRecentNotifications(statsJson.recentNotifications || []);
      }

      if (!targetCustomerId && subsJson.subscribers?.length > 0) {
        const firstActive = (subsJson.subscribers as SubscriberRow[]).find(
          (s) => s.subscriptionStatus === "active"
        );
        if (firstActive) {
          setTargetCustomerId(firstActive.customerId);
          setTargetCustomerLabel(`${firstActive.fullName} (${firstActive.maskedPhone})`);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ غير متوقع.");
    } finally {
      setLoadingSubs(false);
    }
  }, [statusFilter, page, search, targetCustomerId]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadSubscribers(), 200);
    return () => window.clearTimeout(t);
  }, [loadSubscribers]);

  const openSubscriberDetail = async (customerId: string) => {
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/admin/push/subscribers/${encodeURIComponent(customerId)}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (res.ok && json?.success) {
        setDetail(json as SubscriberDetailData);
      }
    } finally {
      setDetailLoading(false);
    }
  };

  const selectForSend = (custId: string, label: string, deviceId = "") => {
    setTargetCustomerId(custId);
    setTargetCustomerLabel(label);
    setTargetDeviceId(deviceId);
    setConfirmSend(false);
    setSendResult(null);
    const el = document.getElementById("push-composer");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    if (!targetCustomerId) {
      setSendResult({ tone: "error", text: "يرجى اختيار عميل مشترك نشط أولاً من الجدول." });
      return;
    }
    if (!confirmSend) {
      setSendResult({ tone: "error", text: "يرجى تفعيل مربع التأكيد الصريح قبل الإرسال." });
      return;
    }

    setSending(true);
    setSendResult(null);
    try {
      const res = await fetch("/api/admin/push/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: targetCustomerId,
          subscriptionId: targetDeviceId || undefined,
          title: title.trim(),
          body: body.trim(),
          targetUrl: targetUrl.trim() || "/",
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        setSendResult({
          tone: "error",
          text: json?.message || "فشل إرسال الإشعار.",
        });
        return;
      }

      const accepted = Number(json?.result?.acceptedByPushService ?? 0);
      setSendResult({
        tone: accepted > 0 ? "success" : "error",
        text:
          accepted > 0
            ? `قبلت خدمة الدفع الإشعار لـ ${accepted} من أصل ${json.result.totalTargets} جهاز (HTTP 201/202 — قبول خدمة الدفع لا يثبت وحده عرض الجهاز).`
            : "رفضت خدمة الدفع الإشعار — راجع السبب الدقيق بالأسفل.",
        devices: Array.isArray(json?.result?.devices) ? json.result.devices : [],
      });
      setConfirmSend(false);
      await loadSubscribers();
      if (detail?.customer.id === targetCustomerId) {
        await openSubscriberDetail(targetCustomerId);
      }
    } catch {
      setSendResult({ tone: "error", text: "تعذّر الاتصال بالخادم." });
    } finally {
      setSending(false);
    }
  };

  return (
    <AdminShell
      title="العملاء المشتركون في الإشعارات"
      subtitle="عرض العملاء المشتركين الفعليين (بفصل واضح بين عدد العملاء وعدد الأجهزة)، وإرسال إشعارات فردية مع تشخيص دقيق للأخطاء."
      actions={
        <Link
          href="/admin/campaigns"
          className="px-4 py-2 rounded-xl bg-[#2D1D13] hover:bg-[#765333] text-[#FAF6F0] text-xs sm:text-sm font-bold transition-colors"
        >
          إرسال لحملة جماعية ←
        </Link>
      }
    >
      <div className="space-y-8">
        {!configured && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-sm">
            <strong>تنبيه VAPID:</strong> مفاتيح <code>VAPID_PUBLIC_KEY</code> و
            <code>VAPID_PRIVATE_KEY</code> و<code>VAPID_SUBJECT</code> غير مضبوطة في بيئة التشغيل.
          </div>
        )}

        {/* Practical Summary Strip: Unique Customers vs Devices */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-white border border-[#D8C1A7]">
            <p className="text-xs font-bold text-[#594536]">العملاء المشتركون النشطون (أشخاص فريدون)</p>
            <p className="text-2xl font-black text-[#2D1D13] mt-1">
              {summary.activeSubscriberCustomers}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-[#D8C1A7]">
            <p className="text-xs font-bold text-[#594536]">إجمالي الأجهزة النشطة</p>
            <p className="text-2xl font-black text-[#765333] mt-1">{summary.activeDevices}</p>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-[#D8C1A7]">
            <p className="text-xs font-bold text-[#594536]">عملاء باشتراك غير نشط / منتهٍ</p>
            <p className="text-2xl font-black text-stone-700 mt-1">
              {summary.inactiveOrInvalidCustomers}
            </p>
          </div>
        </section>

        {/* Section 1: Practical Subscribers Table */}
        <section className="rounded-2xl bg-white border border-[#D8C1A7] overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[#F5E8DA] flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base sm:text-lg font-extrabold text-[#2D1D13]">
              قائمة العملاء المشتركين في الإشعارات
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="ابحث بالاسم أو رقم الموبايل..."
                className="px-3.5 py-2 rounded-xl border border-[#D8C1A7] bg-[#FAF6F0] text-xs sm:text-sm text-[#2D1D13] min-w-[200px]"
              />
              <div className="flex items-center gap-1 bg-[#FAF6F0] p-1 rounded-xl border border-[#D8C1A7] text-xs">
                {[
                  { key: "active", label: "النشطون" },
                  { key: "inactive", label: "غير نشط / منتهٍ" },
                  { key: "all", label: "الكل" },
                ].map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => {
                      setStatusFilter(f.key as "active" | "inactive" | "all");
                      setPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                      statusFilter === f.key
                        ? "bg-[#2D1D13] text-[#FAF6F0]"
                        : "text-[#594536] hover:bg-[#F5E8DA]"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {error && <div className="p-4 bg-red-50 text-red-700 text-xs">{error}</div>}

          {loadingSubs ? (
            <div className="p-10 text-center text-sm text-[#594536]">جاري تحميل المشتركين...</div>
          ) : subscribers.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-sm font-bold text-[#2D1D13]">
                لا يوجد عملاء مطابقون لهذا الفلتر حالياً.
              </p>
              <p className="text-xs text-[#594536]">
                التسجيل كعميل وحده لا يُفعّل الإشعارات — يجب أن يضغط العميل «فعّل الإشعارات» من
                صفحة{" "}
                <Link href="/notifications" className="text-[#765333] font-bold underline">
                  /notifications
                </Link>{" "}
                أو بطاقة الإشعارات بعد التسجيل.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs sm:text-sm min-w-[760px]">
                <thead className="bg-[#F5E8DA]/70 text-[#2D1D13] text-xs font-bold">
                  <tr>
                    <th className="px-4 py-3">العميل</th>
                    <th className="px-4 py-3">الموبايل</th>
                    <th className="px-4 py-3">الأجهزة النشطة</th>
                    <th className="px-4 py-3">الحالة</th>
                    <th className="px-4 py-3">تاريخ الاشتراك</th>
                    <th className="px-4 py-3">آخر قبول (Push)</th>
                    <th className="px-4 py-3">آخر فشل وسببه</th>
                    <th className="px-4 py-3">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5E8DA]">
                  {subscribers.map((s) => (
                    <tr key={s.customerId} className="hover:bg-[#FAF6F0]/70">
                      <td className="px-4 py-3 font-bold text-[#2D1D13]">{s.fullName}</td>
                      <td className="px-4 py-3 font-mono text-xs text-[#594536]" dir="ltr">
                        {s.maskedPhone}
                      </td>
                      <td className="px-4 py-3 font-bold text-[#2D1D13]">
                        {s.activeDevices} جهاز
                        {s.inactiveDevices > 0 && (
                          <span className="block text-[11px] font-normal text-stone-500">
                            +{s.inactiveDevices} غير نشط
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            s.subscriptionStatus === "active"
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                              : s.subscriptionStatus === "invalid"
                              ? "bg-red-50 text-red-700 border-red-200"
                              : "bg-stone-100 text-stone-700 border-stone-200"
                          }`}
                        >
                          {s.subscriptionStatus === "active"
                            ? "نشط"
                            : s.subscriptionStatus === "invalid"
                            ? "غير صالح"
                            : "غير نشط"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#594536]">{fmtDate(s.subscribedAt)}</td>
                      <td className="px-4 py-3 text-xs text-emerald-800">
                        {fmtDate(s.lastAcceptedAt)}
                      </td>
                      <td className="px-4 py-3 text-xs max-w-[200px]">
                        {s.lastFailureAt ? (
                          <div className="space-y-0.5">
                            <span className="text-red-700 font-mono text-[11px] block" dir="ltr">
                              {s.lastFailureCategory}
                            </span>
                            <span className="text-[#594536] text-[11px] block">
                              {fmtDate(s.lastFailureAt)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-stone-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void openSubscriberDetail(s.customerId)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#F5E8DA] hover:bg-[#D8C1A7] text-[#2D1D13] text-xs font-bold cursor-pointer"
                          >
                            الأجهزة والسجل
                          </button>
                          {s.subscriptionStatus === "active" && (
                            <button
                              type="button"
                              onClick={() =>
                                selectForSend(
                                  s.customerId,
                                  `${s.fullName} (${s.maskedPhone})`
                                )
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-[#2D1D13] hover:bg-[#765333] text-[#FAF6F0] text-xs font-bold cursor-pointer"
                            >
                              إرسال
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="px-5 py-3 border-t border-[#F5E8DA] flex items-center justify-between text-xs">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg bg-[#FAF6F0] border border-[#D8C1A7] disabled:opacity-40 cursor-pointer"
              >
                السابق
              </button>
              <span className="text-[#594536] font-semibold">
                صفحة {page} من {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-lg bg-[#FAF6F0] border border-[#D8C1A7] disabled:opacity-40 cursor-pointer"
              >
                التالي
              </button>
            </div>
          )}
        </section>

        {/* Section 2: Notification Composer + Live Preview + Explicit Confirmation */}
        <section
          id="push-composer"
          className="p-6 rounded-2xl bg-white border border-[#D8C1A7] grid grid-cols-1 lg:grid-cols-2 gap-6"
        >
          <form onSubmit={(e) => void handleSendTest(e)} className="space-y-4">
            <div>
              <h2 className="text-lg font-extrabold text-[#2D1D13]">إرسال إشعار لعميل محدد</h2>
              <p className="text-xs text-[#594536] mt-0.5">
                اختر العميل من الجدول أعلاه أو أرسل إلى جمهور كامل من صفحة{" "}
                <Link href="/admin/campaigns" className="text-[#765333] font-bold underline">
                  الحملات الذكية
                </Link>
                .
              </p>
            </div>

            <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#D8C1A7] text-xs flex items-center justify-between gap-2">
              <div>
                <span className="text-[#594536]">المستلم المحدد: </span>
                <strong className="text-[#2D1D13]">
                  {targetCustomerLabel || "لم يتم اختيار عميل بعد"}
                </strong>
                {targetDeviceId && (
                  <span className="block text-[11px] text-[#765333] mt-0.5">
                    موجّه لجهاز محدد فقط
                  </span>
                )}
              </div>
              {targetDeviceId && (
                <button
                  type="button"
                  onClick={() => setTargetDeviceId("")}
                  className="text-[11px] text-[#765333] underline cursor-pointer"
                >
                  كل أجهزة العميل
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-[#2D1D13] mb-1">عنوان الإشعار</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={80}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8C1A7] bg-[#FAF6F0] text-sm text-[#2D1D13]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#2D1D13] mb-1">نص الرسالة</label>
              <textarea
                rows={3}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                maxLength={240}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8C1A7] bg-[#FAF6F0] text-sm text-[#2D1D13] resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#2D1D13] mb-1">
                الصفحة المستهدفة عند النقر
              </label>
              <select
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8C1A7] bg-[#FAF6F0] text-sm text-[#2D1D13]"
              >
                {TARGET_DESTINATIONS.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 cursor-pointer">
              <input
                type="checkbox"
                checked={confirmSend}
                onChange={(e) => setConfirmSend(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                أؤكد إرسال هذا الإشعار إلى <strong>{targetCustomerLabel || "العميل المحدد"}</strong>.
              </span>
            </label>

            {sendResult && (
              <div
                className={`text-xs rounded-xl px-4 py-3 border space-y-2 ${
                  sendResult.tone === "success"
                    ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                    : "bg-red-50 border-red-200 text-red-800"
                }`}
              >
                <p className="font-bold">{sendResult.text}</p>
                {sendResult.devices && sendResult.devices.length > 0 && (
                  <div className="space-y-1.5 pt-1 border-t border-current/15">
                    {sendResult.devices.map((dev, idx) => (
                      <div
                        key={dev.deliveryId || idx}
                        className="p-2.5 rounded-lg bg-white/90 text-[#2D1D13] space-y-1"
                      >
                        <div className="flex flex-wrap items-center gap-2 font-bold">
                          <span>
                            الجهاز ({dev.platform || "unknown"} / {dev.browser || "browser"}):
                          </span>
                          <span
                            className={
                              dev.status === "accepted" ? "text-emerald-700" : "text-red-700"
                            }
                          >
                            {dev.status === "accepted"
                              ? `مقبول من خدمة الدفع (HTTP ${dev.httpStatus ?? 201})`
                              : `فشل (${dev.errorCode || dev.errorCategory || "UNKNOWN_PUSH_ERROR"})`}
                          </span>
                          {dev.status === "failed" && (
                            <span className="font-mono text-[11px] text-[#594536]" dir="ltr">
                              HTTP: {dev.httpStatus ?? "N/A"}
                            </span>
                          )}
                        </div>
                        {dev.arabicExplanation && (
                          <p className="text-[11px] text-[#594536]">{dev.arabicExplanation}</p>
                        )}
                        {dev.status === "failed" && (
                          <div className="flex flex-wrap gap-2 text-[11px]">
                            <span className="px-2 py-0.5 rounded bg-[#F5E8DA] font-semibold">
                              إعادة المحاولة: {dev.retryable ? "مناسبة" : "غير مناسبة"}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-stone-100 font-semibold">
                              تعطيل الاشتراك:{" "}
                              {dev.subscriptionDeactivated ? "نعم (تم التعطيل)" : "لا"}
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={sending || !configured || !targetCustomerId}
              className="px-6 py-2.5 rounded-xl bg-[#2D1D13] hover:bg-[#765333] disabled:opacity-50 text-[#FAF6F0] text-sm font-bold transition-colors cursor-pointer"
            >
              {sending ? "جاري الإرسال..." : "تأكيد وإرسال الإشعار"}
            </button>
          </form>

          {/* Live Notification Preview */}
          <div className="p-5 rounded-2xl bg-[#2D1D13] text-[#FAF6F0] flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between text-xs text-[#D8C1A7]">
              <span>معاينة الإشعار قبل الإرسال</span>
              <span dir="ltr">{targetUrl}</span>
            </div>
            <div className="p-4 rounded-2xl bg-[#FAF6F0] text-[#2D1D13] shadow-lg space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-[#765333] font-bold">
                <span>Doctor&apos;s Coffee</span>
                <span>الآن</span>
              </div>
              <p className="text-sm font-extrabold">{title.trim() || "عنوان الإشعار"}</p>
              <p className="text-xs text-[#594536] leading-relaxed">
                {body.trim() || "نص الرسالة يظهر هنا..."}
              </p>
            </div>
            <p className="text-[11px] text-[#D8C1A7] leading-relaxed">
              ملاحظة دقة القياس: «مقبول من خدمة الدفع (HTTP 201/202)» يعني أن خادم المتصفح استلم
              الإشعار بنجاح، ولا يثبت وحده ظهور الإشعار على شاشة العميل.
            </p>
          </div>
        </section>

        {/* Section 3: Recent Delivery Log */}
        {recentNotifications.length > 0 && (
          <section className="bg-white rounded-2xl border border-[#D8C1A7] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#F5E8DA]">
              <h2 className="text-base font-bold text-[#2D1D13]">سجل محاولات الإرسال الأخيرة</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs min-w-[650px]">
                <thead className="bg-[#F5E8DA]/60 text-[#2D1D13] font-bold">
                  <tr>
                    <th className="px-4 py-3">العنوان</th>
                    <th className="px-4 py-3">الرابط</th>
                    <th className="px-4 py-3">الأجهزة</th>
                    <th className="px-4 py-3">مقبول (Push)</th>
                    <th className="px-4 py-3">فاشل</th>
                    <th className="px-4 py-3">الحالة والتشخيص</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5E8DA]">
                  {recentNotifications.map((n) => {
                    const failedDiag = (n.deliveries || []).find((d) => d.status === "failed");
                    const acceptedDiag = (n.deliveries || []).find((d) => d.status === "accepted");
                    return (
                      <tr key={n.id}>
                        <td className="px-4 py-3 font-bold text-[#2D1D13]">{n.title}</td>
                        <td className="px-4 py-3 font-mono text-[#594536]" dir="ltr">
                          {n.target_url}
                        </td>
                        <td className="px-4 py-3">{n.total_targets}</td>
                        <td className="px-4 py-3 text-emerald-700 font-bold">{n.accepted_count}</td>
                        <td className="px-4 py-3 text-red-700 font-bold">{n.failed_count}</td>
                        <td className="px-4 py-3 space-y-0.5">
                          <span className="font-bold text-[#2D1D13] block">
                            {n.status}
                            {acceptedDiag?.httpStatus ? ` (HTTP ${acceptedDiag.httpStatus})` : ""}
                          </span>
                          {failedDiag && (
                            <div className="text-[11px] text-red-700 space-y-0.5 max-w-xs">
                              <span className="font-mono font-bold block" dir="ltr">
                                {failedDiag.errorCategory} • HTTP {failedDiag.httpStatus ?? "N/A"}
                              </span>
                              <span className="text-[#594536] block">
                                {failedDiag.arabicExplanation}
                              </span>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>

      {/* Subscriber Devices & History Drawer */}
      {(detail || detailLoading) && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-end">
          <div className="w-full max-w-lg bg-[#FAF6F0] h-full overflow-y-auto p-6 space-y-5 shadow-2xl border-r border-[#D8C1A7]">
            <div className="flex items-center justify-between border-b border-[#D8C1A7] pb-3">
              <h2 className="text-lg font-extrabold text-[#2D1D13]">أجهزة وسجل إشعارات العميل</h2>
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="px-3 py-1 rounded-lg bg-[#F5E8DA] text-xs font-bold text-[#2D1D13] cursor-pointer"
              >
                إغلاق
              </button>
            </div>

            {detailLoading || !detail ? (
              <p className="text-sm text-[#594536]">جاري تحميل التفاصيل...</p>
            ) : (
              <>
                <div className="p-4 rounded-2xl bg-white border border-[#D8C1A7] flex items-center justify-between gap-2">
                  <div>
                    <p className="font-extrabold text-[#2D1D13]">{detail.customer.fullName}</p>
                    <p className="text-xs font-mono text-[#594536]" dir="ltr">
                      {detail.customer.maskedPhone}
                    </p>
                  </div>
                  <Link
                    href="/admin/customers"
                    className="px-3 py-1.5 rounded-lg bg-[#F5E8DA] text-[#2D1D13] text-xs font-bold"
                  >
                    ملف العميل ←
                  </Link>
                </div>

                {/* Devices List */}
                <div className="space-y-2.5">
                  <h3 className="text-sm font-bold text-[#2D1D13]">
                    الأجهزة المسجلة ({detail.devices.length})
                  </h3>
                  {detail.devices.map((d) => (
                    <div
                      key={d.id}
                      className="p-3.5 rounded-xl bg-white border border-[#D8C1A7] text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#2D1D13]">
                          {d.deviceLabel || `${d.browser || "Browser"} — ${d.platform || "unknown"}`}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold text-[11px] ${
                            d.status === "active"
                              ? "bg-emerald-50 text-emerald-800"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {d.status === "active" ? "نشط" : d.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#594536]">
                        تاريخ الاشتراك: {fmtDate(d.createdAt)} • آخر قبول: {fmtDate(d.lastSuccessAt)}
                      </p>
                      {d.lastFailureCategory && (
                        <p className="text-[11px] text-red-700">
                          آخر فشل: <span className="font-mono">{d.lastFailureCategory}</span> —{" "}
                          {d.lastFailureArabic}
                        </p>
                      )}
                      {d.status === "active" && (
                        <button
                          type="button"
                          onClick={() => {
                            selectForSend(
                              detail.customer.id,
                              `${detail.customer.fullName} (${detail.customer.maskedPhone})`,
                              d.id
                            );
                            setDetail(null);
                          }}
                          className="mt-1 px-3 py-1 rounded-lg bg-[#2D1D13] text-[#FAF6F0] text-[11px] font-bold cursor-pointer"
                        >
                          اختبار الإرسال لهذا الجهاز
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Recent Notification History */}
                <div className="space-y-2.5">
                  <h3 className="text-sm font-bold text-[#2D1D13]">
                    سجل الإشعارات الأخيرة ({detail.history.length})
                  </h3>
                  {detail.history.length === 0 ? (
                    <p className="text-xs text-[#594536] bg-white p-4 rounded-xl border border-[#D8C1A7]">
                      لم تُرسل إشعارات لهذا العميل بعد.
                    </p>
                  ) : (
                    detail.history.map((h) => (
                      <div
                        key={h.deliveryId}
                        className="p-3 rounded-xl bg-white border border-[#D8C1A7] text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <strong className="text-[#2D1D13]">{h.title}</strong>
                          <span className="font-mono text-[11px] text-[#765333]">
                            {h.status} {h.httpStatus ? `(${h.httpStatus})` : ""}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#594536]">{fmtDate(h.createdAt)}</p>
                        {h.arabicExplanation && (
                          <p className="text-[11px] text-red-700">{h.arabicExplanation}</p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
