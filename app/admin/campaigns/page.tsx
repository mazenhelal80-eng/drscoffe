"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import {
  CAMPAIGN_GOALS,
  CAMPAIGN_STATUS_META,
  SEGMENT_DEFINITIONS,
  type AudiencePreviewResult,
  type CampaignGoal,
  type CampaignStatus,
  type SegmentKey,
  type SegmentLogic,
  type SegmentRule,
} from "@/lib/campaigns/types";
import {
  CAMPAIGN_TEMPLATES,
  buildRuleBasedSuggestions,
} from "@/lib/campaigns/templates";

interface CampaignRow {
  id: string;
  name: string;
  goal: CampaignGoal;
  status: CampaignStatus;
  segment_rules: SegmentRule[];
  segment_logic: SegmentLogic;
  title: string;
  body: string;
  target_url: string;
  image_url: string | null;
  cta_label: string | null;
  scheduled_at: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  targeted_customers_count: number;
  eligible_subscriptions_count: number;
  accepted_count: number;
  failed_count: number;
  clicked_count: number;
  clickRate: number;
  attributedOrders: number;
  attributedRevenue: number;
}

interface CampaignDetailData {
  campaign: CampaignRow;
  deliveryStats: {
    queued: number;
    attempted: number;
    accepted: number;
    failed: number;
    clicked: number;
    closed: number;
  };
  clickRate: number;
  attributedOrders: Array<{
    id: string;
    order_number: string;
    status: string;
    total: number | null;
    subtotal: number;
    created_at: string;
  }>;
  attributedRevenue: number;
}

interface TestRecipient {
  customerId: string;
  fullName: string;
  maskedPhone: string;
  activeDevices: number;
}

const TARGET_URL_OPTIONS = [
  { value: "/", label: "الصفحة الرئيسية (/)" },
  { value: "/shop", label: "المتجر والبن (/shop)" },
  { value: "/drinks", label: "المشروبات (/drinks)" },
  { value: "/register", label: "صفحة التسجيل والخصم (/register)" },
  { value: "/notifications", label: "إعدادات الإشعارات (/notifications)" },
];

function fmtCairo(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("ar-EG", {
      timeZone: "Africa/Cairo",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 16);
  }
}

export default function AdminCampaignsPage() {
  const [campaigns, setCampaigns] = useState<CampaignRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sort, setSort] = useState("newest");

  // Builder state
  const [builderOpen, setBuilderOpen] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [goal, setGoal] = useState<CampaignGoal>("new_offer");
  const [selectedSegments, setSelectedSegments] = useState<SegmentKey[]>(["all_registered"]);
  const [segmentLogic, setSegmentLogic] = useState<SegmentLogic>("AND");
  const [audiencePreview, setAudiencePreview] = useState<AudiencePreviewResult | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [bodyText, setBodyText] = useState("");
  const [targetUrl, setTargetUrl] = useState("/shop");
  const [ctaLabel, setCtaLabel] = useState("");

  const [scheduleMode, setScheduleMode] = useState<"draft" | "scheduled" | "send_now">("draft");
  const [scheduledLocal, setScheduledLocal] = useState("");
  const [confirmSendChecked, setConfirmSendChecked] = useState(false);

  const [testRecipients, setTestRecipients] = useState<TestRecipient[]>([]);
  const [recipientsError, setRecipientsError] = useState<string | null>(null);
  const [testCustomerId, setTestCustomerId] = useState("");
  const [saving, setSaving] = useState(false);
  const [builderMsg, setBuilderMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Detail drawer state
  const [detail, setDetail] = useState<CampaignDetailData | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadCampaigns = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ status: statusFilter, sort });
      if (search.trim()) qs.set("search", search.trim());
      const res = await fetch(`/api/admin/campaigns?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message || "تعذّر تحميل الحملات.");
      setCampaigns(json.campaigns || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ غير متوقع.");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, sort]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadCampaigns(), 200);
    return () => window.clearTimeout(t);
  }, [loadCampaigns]);

  // Open builder automatically if ?new=1
  useEffect(() => {
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search);
      if (p.get("new") === "1") setBuilderOpen(true);
    }
  }, []);

  // Load active test recipients from the single source of truth (/api/admin/push/subscribers)
  useEffect(() => {
    if (!builderOpen) return;
    let active = true;
    setRecipientsError(null);
    fetch("/api/admin/push/subscribers?status=active&pageSize=50", { cache: "no-store" })
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j?.message || "تعذّر تحميل قائمة المشتركين في الإشعارات.");
        return j;
      })
      .then((j) => {
        if (!active) return;
        const rows = Array.isArray(j?.subscribers)
          ? (j.subscribers as Array<{
              customerId: string;
              fullName: string;
              maskedPhone: string;
              activeDevices: number;
            }>)
          : [];
        setTestRecipients(rows);
        if (rows.length > 0 && !testCustomerId) {
          setTestCustomerId(rows[0].customerId);
        }
      })
      .catch((err) => {
        if (active) {
          setRecipientsError(
            err instanceof Error ? err.message : "تعذّر تحميل بيانات مشتركي الإشعارات بسبب خطأ في النظام."
          );
        }
      });
    return () => {
      active = false;
    };
  }, [builderOpen, testCustomerId]);

  // Live audience preview whenever segment rules change
  const refreshAudiencePreview = useCallback(async () => {
    if (!builderOpen) return;
    setPreviewLoading(true);
    setPreviewError(null);
    try {
      const res = await fetch("/api/admin/segments/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rules: selectedSegments.map((s) => ({ segment: s })),
          logic: segmentLogic,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.preview) {
        throw new Error(json?.message || "تعذّر حساب شريحة الجمهور بسبب خطأ في الخادم.");
      }
      setAudiencePreview(json.preview);
    } catch (err) {
      setAudiencePreview(null);
      setPreviewError(
        err instanceof Error ? err.message : "بيانات الاشتراكات غير متاحة حالياً بسبب خطأ في النظام."
      );
    } finally {
      setPreviewLoading(false);
    }
  }, [builderOpen, selectedSegments, segmentLogic]);

  useEffect(() => {
    void refreshAudiencePreview();
  }, [refreshAudiencePreview]);

  const suggestions = useMemo(
    () =>
      buildRuleBasedSuggestions({
        goal,
        title,
        body: bodyText,
        targetUrl,
      }),
    [goal, title, bodyText, targetUrl]
  );

  const resetBuilder = () => {
    setEditingId(null);
    setStep(1);
    setGoal("new_offer");
    setSelectedSegments(["all_registered"]);
    setSegmentLogic("AND");
    setName("");
    setTitle("");
    setBodyText("");
    setTargetUrl("/shop");
    setCtaLabel("");
    setScheduleMode("draft");
    setScheduledLocal("");
    setConfirmSendChecked(false);
    setBuilderMsg(null);
  };

  const applyTemplate = (tplId: string) => {
    const tpl = CAMPAIGN_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    resetBuilder();
    setGoal(tpl.goal);
    setName(tpl.nameAr);
    setTitle(tpl.title);
    setBodyText(tpl.body);
    setTargetUrl(tpl.targetUrl);
    setCtaLabel(tpl.ctaLabel);
    setSelectedSegments(tpl.recommendedSegments);
    setBuilderOpen(true);
    setStep(2);
  };

  const toggleSegment = (seg: SegmentKey) => {
    setSelectedSegments((prev) => {
      if (prev.includes(seg)) {
        const next = prev.filter((x) => x !== seg);
        return next.length > 0 ? next : prev;
      }
      if (prev.length >= 5) return prev;
      return [...prev, seg];
    });
  };

  const saveOrSendCampaign = async (action: "draft" | "scheduled" | "send_now" | "send_test") => {
    setBuilderMsg(null);

    if (action === "send_now" && !confirmSendChecked) {
      setBuilderMsg({
        type: "err",
        text: "يرجى تفعيل مربع التأكيد الصريح قبل إرسال الحملة للجمهور.",
      });
      return;
    }

    setSaving(true);
    try {
      // 1. Create or update campaign first (always saved as draft or scheduled)
      const savePayload = {
        name: name.trim() || title.trim().slice(0, 60) || "حملة جديدة",
        goal,
        title: title.trim(),
        body: bodyText.trim(),
        targetUrl: targetUrl.trim() || "/",
        ctaLabel: ctaLabel.trim() || null,
        segmentRules: selectedSegments.map((s) => ({ segment: s })),
        segmentLogic,
        mode: action === "scheduled" ? "scheduled" : "draft",
        scheduledAt:
          action === "scheduled" && scheduledLocal
            ? new Date(scheduledLocal).toISOString()
            : null,
      };

      const saveRes = await fetch(
        editingId ? `/api/admin/campaigns/${editingId}` : "/api/admin/campaigns",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(savePayload),
        }
      );
      const saveJson = await saveRes.json();
      if (!saveRes.ok) {
        throw new Error(saveJson?.message || "تعذّر حفظ الحملة.");
      }

      const campId: string = saveJson.campaign.id;
      setEditingId(campId);

      if (action === "draft") {
        setBuilderMsg({ type: "ok", text: "تم حفظ الحملة كمسودة بأمان (لم يتم الإرسال)." });
        void loadCampaigns();
        return;
      }

      if (action === "scheduled") {
        setBuilderMsg({ type: "ok", text: "تمت جدولة الحملة بنجاح حسب توقيت القاهرة." });
        void loadCampaigns();
        return;
      }

      // 2. Send Test or Send Now
      const sendRes = await fetch(`/api/admin/campaigns/${campId}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          action === "send_test"
            ? { mode: "send_test", testCustomerId }
            : { mode: "send_now", confirm: true }
        ),
      });
      const sendJson = await sendRes.json();
      if (!sendRes.ok) {
        throw new Error(sendJson?.message || "فشل تنفيذ الإرسال.");
      }

      if (action === "send_test") {
        const s = sendJson.summary;
        setBuilderMsg({
          type: "ok",
          text: `تم إرسال التجربة: مقبول من Push Service (${s.acceptedByPushService}) • فشل (${s.failed}).`,
        });
      } else {
        const r = sendJson.result;
        setBuilderMsg({
          type: "ok",
          text: `تم تنفيذ الحملة (${r.status}): مقبول (${r.acceptedByPushService}) • فشل (${r.failed}) • متبقي (${r.remainingQueued}).`,
        });
        void loadCampaigns();
      }
    } catch (err) {
      setBuilderMsg({
        type: "err",
        text: err instanceof Error ? err.message : "حدث خطأ غير متوقع.",
      });
    } finally {
      setSaving(false);
    }
  };

  const openDetail = async (id: string) => {
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/admin/campaigns/${id}`);
      const json = await res.json();
      if (res.ok && json?.success) {
        setDetail(json as CampaignDetailData);
      }
    } finally {
      setDetailLoading(false);
    }
  };

  const cancelCampaign = async (id: string) => {
    const res = await fetch(`/api/admin/campaigns/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "cancel" }),
    });
    if (res.ok) {
      void loadCampaigns();
      if (detail?.campaign.id === id) {
        void openDetail(id);
      }
    }
  };

  return (
    <AdminShell
      title="مدير الحملات الذكية (Push Campaigns)"
      subtitle="إنشاء وجدولة وإرسال حملات إشعارات مستهدفة مبنية على شرائح عملاء حقيقية مع تتبع النقرات والطلبات."
      actions={
        <button
          type="button"
          onClick={() => {
            resetBuilder();
            setBuilderOpen(true);
          }}
          className="px-4 py-2.5 rounded-xl bg-[#2D1D13] hover:bg-[#765333] text-[#FAF6F0] text-sm font-bold transition-colors cursor-pointer"
        >
          + إنشاء حملة جديدة
        </button>
      }
    >
      {/* Quick-Start Built-in Templates */}
      <section className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-[#2D1D13]">قوالب حملات جاهزة (قابلة للتعديل)</h2>
          <span className="text-xs text-[#594536]">اختر قالباً للبدء السريع بدون إرسال تلقائي</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {CAMPAIGN_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => applyTemplate(tpl.id)}
              className="text-right p-4 rounded-2xl bg-white border border-[#D8C1A7] hover:border-[#765333] transition-colors space-y-1.5 cursor-pointer"
            >
              <span className="inline-block px-2 py-0.5 rounded-md bg-[#F5E8DA] text-[#765333] text-[11px] font-bold">
                {tpl.nameAr}
              </span>
              <p className="text-sm font-bold text-[#2D1D13] line-clamp-1">{tpl.title}</p>
              <p className="text-xs text-[#594536] line-clamp-2">{tpl.body}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Search, Status Filter & Sort */}
      <section className="mb-5 p-4 rounded-2xl bg-white border border-[#D8C1A7] flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث باسم الحملة أو عنوان الإشعار..."
          className="flex-1 min-w-[200px] px-3.5 py-2 rounded-xl border border-[#D8C1A7] text-sm text-[#2D1D13] bg-[#FAF6F0]"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#D8C1A7] text-sm text-[#2D1D13] bg-white"
        >
          <option value="all">جميع الحالات</option>
          <option value="draft">مسودة</option>
          <option value="scheduled">مجدولة</option>
          <option value="queued">في الانتظار</option>
          <option value="sending">جاري الإرسال</option>
          <option value="completed">مكتملة</option>
          <option value="partially_failed">مكتملة جزئياً</option>
          <option value="failed">فشلت</option>
          <option value="cancelled">ملغاة</option>
        </select>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#D8C1A7] text-sm text-[#2D1D13] bg-white"
        >
          <option value="newest">الأحدث إنشاءً</option>
          <option value="scheduled">موعد الجدولة</option>
          <option value="clicks">الأعلى نقراً</option>
        </select>
      </section>

      {/* Campaign List Table */}
      <section className="rounded-2xl bg-white border border-[#D8C1A7] overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-[#594536]">جاري تحميل الحملات...</div>
        ) : error ? (
          <div className="p-6 text-sm text-red-700 bg-red-50">{error}</div>
        ) : campaigns.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-base font-bold text-[#2D1D13]">لا توجد حملات مطابقة بعد</p>
            <p className="text-xs text-[#594536]">
              ابدأ بإنشاء حملة جديدة أو اختر أحد القوالب الجاهزة بالأعلى.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-[#F5E8DA]/70 text-[#2D1D13] text-xs font-bold border-b border-[#D8C1A7]">
                <tr>
                  <th className="py-3.5 px-4">الحملة</th>
                  <th className="py-3.5 px-4">الحالة</th>
                  <th className="py-3.5 px-4">الجمهور المؤهل</th>
                  <th className="py-3.5 px-4">مقبول / فاشل</th>
                  <th className="py-3.5 px-4">النقرات (CTR)</th>
                  <th className="py-3.5 px-4">طلبات منسوبة</th>
                  <th className="py-3.5 px-4">الموعد / الإنشاء</th>
                  <th className="py-3.5 px-4">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5E8DA]">
                {campaigns.map((c) => {
                  const st = CAMPAIGN_STATUS_META[c.status] || CAMPAIGN_STATUS_META.draft;
                  const goalLabel = CAMPAIGN_GOALS.find((g) => g.key === c.goal)?.labelAr || c.goal;
                  return (
                    <tr key={c.id} className="hover:bg-[#FAF6F0]/70">
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-[#2D1D13]">{c.name}</p>
                        <p className="text-xs text-[#594536] line-clamp-1">{c.title}</p>
                        <span className="text-[11px] text-[#765333]">{goalLabel}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold border ${st.badgeClass}`}
                        >
                          {st.labelAr}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        <strong className="text-[#2D1D13]">{c.targeted_customers_count}</strong> عميل
                        <span className="block text-[#594536]">{c.eligible_subscriptions_count} جهاز</span>
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        <span className="text-emerald-800 font-bold">{c.accepted_count} مقبول</span>
                        <span className="block text-red-700">{c.failed_count} فاشل</span>
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        <strong className="text-[#2D1D13]">{c.clicked_count}</strong>
                        <span className="block text-[#765333] font-semibold">{c.clickRate}%</span>
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        <strong className="text-[#2D1D13]">{c.attributedOrders}</strong> طلب
                        {c.attributedRevenue > 0 && (
                          <span className="block text-[#765333]">{c.attributedRevenue} ج.م</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#594536]">
                        {c.scheduled_at ? (
                          <span>مجدولة: {fmtCairo(c.scheduled_at)}</span>
                        ) : (
                          <span>{fmtCairo(c.created_at)}</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void openDetail(c.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#F5E8DA] hover:bg-[#D8C1A7] text-[#2D1D13] text-xs font-bold cursor-pointer"
                          >
                            التفاصيل
                          </button>
                          {(c.status === "scheduled" || c.status === "queued") && (
                            <button
                              type="button"
                              onClick={() => void cancelCampaign(c.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold cursor-pointer"
                            >
                              إلغاء
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 5-Step Campaign Builder Modal */}
      {builderOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-4xl bg-[#FAF6F0] rounded-3xl border border-[#D8C1A7] shadow-2xl overflow-hidden my-6">
            {/* Header */}
            <div className="px-6 py-4 bg-[#2D1D13] text-[#FAF6F0] flex items-center justify-between">
              <div>
                <h2 className="text-lg font-extrabold">منشئ الحملات الذكية</h2>
                <p className="text-xs text-[#D8C1A7]">الخطوة {step} من 5</p>
              </div>
              <button
                type="button"
                onClick={() => setBuilderOpen(false)}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
              >
                إغلاق
              </button>
            </div>

            {/* Stepper */}
            <div className="px-6 py-3 bg-[#F5E8DA]/70 border-b border-[#D8C1A7] flex flex-wrap gap-2 text-xs">
              {[
                { n: 1, label: "1. الهدف" },
                { n: 2, label: "2. الجمهور" },
                { n: 3, label: "3. المحتوى والمعاينة" },
                { n: 4, label: "4. اقتراحات ذكية" },
                { n: 5, label: "5. الجدولة والتأكيد" },
              ].map((s) => (
                <button
                  key={s.n}
                  type="button"
                  onClick={() => setStep(s.n as 1 | 2 | 3 | 4 | 5)}
                  className={`px-3 py-1.5 rounded-xl font-bold cursor-pointer ${
                    step === s.n
                      ? "bg-[#2D1D13] text-[#FAF6F0]"
                      : "bg-white text-[#594536] border border-[#D8C1A7]"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {/* Step Body */}
            <div className="p-6 max-h-[70vh] overflow-y-auto space-y-5">
              {builderMsg && (
                <div
                  className={`p-3.5 rounded-xl text-xs font-bold border ${
                    builderMsg.type === "ok"
                      ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                      : "bg-red-50 border-red-200 text-red-800"
                  }`}
                >
                  {builderMsg.text}
                </div>
              )}

              {/* STEP 1 — Goal */}
              {step === 1 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {CAMPAIGN_GOALS.map((g) => (
                    <button
                      key={g.key}
                      type="button"
                      onClick={() => {
                        setGoal(g.key);
                        setSelectedSegments(g.recommendedSegments);
                      }}
                      className={`text-right p-4 rounded-2xl border transition-colors cursor-pointer ${
                        goal === g.key
                          ? "bg-[#2D1D13] text-[#FAF6F0] border-[#2D1D13]"
                          : "bg-white text-[#2D1D13] border-[#D8C1A7] hover:border-[#765333]"
                      }`}
                    >
                      <p className="font-bold text-sm">{g.labelAr}</p>
                      <p
                        className={`text-xs mt-1 ${
                          goal === g.key ? "text-[#D8C1A7]" : "text-[#594536]"
                        }`}
                      >
                        {g.descriptionAr}
                      </p>
                    </button>
                  ))}
                </div>
              )}

              {/* STEP 2 — Audience Segmentation */}
              {step === 2 && (
                <div className="space-y-4">
                  {/* Quick Audience Presets (Default: All Registered Customers) */}
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-[#594536]">اختيار سريع لجمهور الحملة:</p>
                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          { key: "all_registered" as SegmentKey, label: "كل العملاء المسجلين (الافتراضي)" },
                          { key: "active_push" as SegmentKey, label: "المشتركون في Push فقط" },
                          { key: "without_push" as SegmentKey, label: "غير المشتركين في Push" },
                          { key: "revoked_or_expired_push" as SegmentKey, label: "أوقفوا أو انتهت إشعاراتهم" },
                        ] as const
                      ).map((preset) => {
                        const isSelected =
                          selectedSegments.length === 1 && selectedSegments[0] === preset.key;
                        return (
                          <button
                            key={preset.key}
                            type="button"
                            data-testid={`audience-preset-${preset.key}`}
                            onClick={() => {
                              setSelectedSegments([preset.key]);
                              setSegmentLogic("AND");
                            }}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                              isSelected
                                ? "bg-[#2D1D13] text-[#FAF6F0] border-[#2D1D13]"
                                : "bg-white text-[#2D1D13] border-[#D8C1A7] hover:bg-[#F5E8DA]"
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <p className="text-sm font-bold text-[#2D1D13]">
                      أو خصّص الشريحة (حتى 5 شرائح):
                    </p>
                    <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-[#D8C1A7] text-xs">
                      <button
                        type="button"
                        onClick={() => setSegmentLogic("AND")}
                        className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                          segmentLogic === "AND" ? "bg-[#2D1D13] text-[#FAF6F0]" : "text-[#594536]"
                        }`}
                      >
                        تطابق الكل (AND)
                      </button>
                      <button
                        type="button"
                        onClick={() => setSegmentLogic("OR")}
                        className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                          segmentLogic === "OR" ? "bg-[#2D1D13] text-[#FAF6F0]" : "text-[#594536]"
                        }`}
                      >
                        تطابق أي شرط (OR)
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {SEGMENT_DEFINITIONS.map((seg) => {
                      const active = selectedSegments.includes(seg.key);
                      return (
                        <button
                          key={seg.key}
                          type="button"
                          onClick={() => toggleSegment(seg.key)}
                          className={`text-right p-3.5 rounded-xl border transition-colors cursor-pointer ${
                            active
                              ? "bg-[#F5E8DA] border-[#765333]"
                              : "bg-white border-[#D8C1A7] hover:border-[#B99A79]"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#2D1D13]">{seg.labelAr}</span>
                            <span className="text-xs font-bold text-[#765333]">
                              {active ? "✓ محدد" : "+"}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#594536] mt-1">{seg.descriptionAr}</p>
                        </button>
                      );
                    })}
                  </div>

                  {/* Live Audience Preview Box */}
                  <div className="p-4 rounded-2xl bg-white border border-[#D8C1A7] space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-[#2D1D13]">معاينة الجمهور الفعلي (لحظياً)</h3>
                      {previewLoading && <span className="text-xs text-[#765333]">جاري الحساب...</span>}
                    </div>
                    {previewError && (
                      <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center justify-between gap-2">
                        <span>{previewError}</span>
                        <button
                          type="button"
                          onClick={() => void refreshAudiencePreview()}
                          className="px-2.5 py-1 rounded-lg bg-red-100 hover:bg-red-200 text-red-900 font-bold cursor-pointer shrink-0"
                        >
                          إعادة المحاولة
                        </button>
                      </div>
                    )}
                    {audiencePreview && (
                      <>
                        {audiencePreview.totalRegisteredCustomers === 0 ? (
                          <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#D8C1A7] text-xs text-[#594536] space-y-1">
                            <p className="font-bold text-[#2D1D13]">لا يوجد عملاء مسجلون بعد</p>
                            <p>بمجرد تسجيل العملاء وتفعيلهم للإشعارات سيظهرون هنا كجمهور مؤهل.</p>
                          </div>
                        ) : audiencePreview.totalActivePushCustomers === 0 ? (
                          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-2">
                            <p className="font-bold">
                              يوجد {audiencePreview.totalRegisteredCustomers} عميل مسجّل، لكن لا يوجد
                              عملاء فعّلوا إشعارات المتصفح (Push) حالياً.
                            </p>
                            <p className="text-amber-900">
                              التسجيل في الموقع لا يمنح إذن الإشعارات تلقائياً — يجب على العميل تفعيل
                              الإشعارات من المتصفح أولاً.
                            </p>
                            <Link
                              href="/admin/notifications"
                              className="inline-block font-bold text-[#765333] underline"
                            >
                              مراجعة صفحة المشتركين في الإشعارات ←
                            </Link>
                          </div>
                        ) : null}
                        <div
                          data-testid="audience-breakdown-grid"
                          className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs"
                        >
                          <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#D8C1A7]/70">
                            <span className="text-[#594536] block">إجمالي الجمهور</span>
                            <strong
                              data-testid="audience-total-count"
                              className="text-lg text-[#2D1D13]"
                            >
                              {audiencePreview.matchedCustomersCount}
                            </strong>
                            <span className="block text-[10px] text-[#594536]">عميل مسجّل</span>
                          </div>
                          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200/70">
                            <span className="text-emerald-800 block">قابلون لاستقبال Push</span>
                            <strong
                              data-testid="audience-push-eligible-count"
                              className="text-lg text-emerald-950"
                            >
                              {audiencePreview.eligiblePushCustomersCount}
                            </strong>
                            <span className="block text-[10px] text-emerald-800">عميل لديه اشتراك نشط</span>
                          </div>
                          <div className="p-3 rounded-xl bg-stone-100 border border-stone-200">
                            <span className="text-stone-700 block">غير مشتركين في Push</span>
                            <strong
                              data-testid="audience-non-subscribers-count"
                              className="text-lg text-stone-900"
                            >
                              {audiencePreview.excludedCount}
                            </strong>
                            <span className="block text-[10px] text-stone-600">لا يصلهم Push حالياً</span>
                          </div>
                          <div className="p-3 rounded-xl bg-[#F5E8DA] border border-[#B99A79]/60">
                            <span className="text-[#594536] block">أجهزة مستهدفة</span>
                            <strong
                              data-testid="audience-delivery-targets-count"
                              className="text-lg text-[#2D1D13]"
                            >
                              {audiencePreview.expectedDevicesCount}
                            </strong>
                            <span className="block text-[10px] text-[#594536]">اشتراك جهاز صالح</span>
                          </div>
                        </div>

                        <p className="text-[11px] text-[#594536] leading-relaxed">
                          تفصيل غير المشتركين: لم يفعّلوا الإشعارات ({audiencePreview.exclusionReasons.noActivePush}) • أوقفوا الإذن أو انتهى اشتراكهم ({audiencePreview.exclusionReasons.revokedOrExpiredPush}).
                          <br />
                          إرسال إشعارات Push يتطلب تفعيل الإشعارات على جهاز العميل — يتم الإرسال فقط للأجهزة الصالحة دون حذف غير المشتركين من إجمالي الجمهور.
                        </p>

                        {audiencePreview.sampleCustomers.length > 0 && (
                          <div className="pt-2 border-t border-[#D8C1A7]/60 space-y-1.5">
                            <p className="text-[11px] font-bold text-[#594536]">
                              عينة من الجمهور المطابق ({audiencePreview.sampleCustomers.length}):
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {audiencePreview.sampleCustomers.map((c) => (
                                <span
                                  key={c.id}
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] border ${
                                    c.pushStatus === "active"
                                      ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                                      : c.pushStatus === "revoked_or_expired"
                                      ? "bg-amber-50 border-amber-200 text-amber-900"
                                      : "bg-[#FAF6F0] border-[#D8C1A7] text-[#594536]"
                                  }`}
                                >
                                  <strong className="font-semibold">{c.fullName}</strong>
                                  <span dir="ltr" className="font-mono text-[10px] opacity-80">
                                    {c.maskedPhone}
                                  </span>
                                  <span>
                                    {c.pushStatus === "active"
                                      ? `• ${c.activeDevices} جهاز`
                                      : c.pushStatus === "revoked_or_expired"
                                      ? "• موقوف/منتهي"
                                      : "• غير مشترك"}
                                  </span>
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 3 — Content + Phone Notification Preview */}
              {step === 3 && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-bold text-[#2D1D13] mb-1">اسم الحملة (داخلي)</label>
                      <input
                        type="text"
                        maxLength={100}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="مثال: عرض قهوة الصباح - ديسمبر"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8C1A7] bg-white text-sm"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <label className="font-bold text-[#2D1D13]">عنوان الإشعار</label>
                        <span className="text-[#594536]">{title.length}/80</span>
                      </div>
                      <input
                        type="text"
                        maxLength={80}
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="قهوتك المفضلة بخصم جديد ☕"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8C1A7] bg-white text-sm"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <label className="font-bold text-[#2D1D13]">نص الرسالة</label>
                        <span className="text-[#594536]">{bodyText.length}/240</span>
                      </div>
                      <textarea
                        rows={3}
                        maxLength={240}
                        value={bodyText}
                        onChange={(e) => setBodyText(e.target.value)}
                        placeholder="اكتب رسالة واضحة ومختصرة تشجع العميل على فتح المتجر..."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8C1A7] bg-white text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-[#2D1D13] mb-1">الصفحة المستهدفة</label>
                        <select
                          value={targetUrl}
                          onChange={(e) => setTargetUrl(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl border border-[#D8C1A7] bg-white text-sm"
                        >
                          {TARGET_URL_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#2D1D13] mb-1">CTA (اختياري)</label>
                        <input
                          type="text"
                          maxLength={40}
                          value={ctaLabel}
                          onChange={(e) => setCtaLabel(e.target.value)}
                          placeholder="تصفح الآن"
                          className="w-full px-3 py-2.5 rounded-xl border border-[#D8C1A7] bg-white text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Live Mobile Notification Preview */}
                  <div className="p-5 rounded-2xl bg-[#2D1D13] text-[#FAF6F0] flex flex-col justify-between space-y-4">
                    <div className="flex items-center justify-between text-[11px] text-[#D8C1A7]">
                      <span>معاينة حية على شاشة الهاتف</span>
                      <span>9:41</span>
                    </div>
                    <div className="p-4 rounded-2xl bg-[#FAF6F0] text-[#2D1D13] shadow-lg space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-[#765333] font-bold">
                        <span className="flex items-center gap-1.5">
                          <span className="w-4 h-4 rounded-md bg-[#2D1D13] text-[#FAF6F0] inline-flex items-center justify-center text-[9px]">
                            DC
                          </span>
                          Doctor&apos;s Coffee
                        </span>
                        <span>الآن</span>
                      </div>
                      <p className="text-sm font-extrabold text-[#2D1D13]">
                        {title.trim() || "عنوان الإشعار يظهر هنا"}
                      </p>
                      <p className="text-xs text-[#594536] leading-relaxed">
                        {bodyText.trim() || "نص الإشعار المختصر يظهر للعميل هنا بشكل واضح ومريح."}
                      </p>
                      {ctaLabel.trim() && (
                        <span className="inline-block mt-1 px-2.5 py-1 rounded-lg bg-[#F5E8DA] text-[#765333] text-[11px] font-bold">
                          {ctaLabel}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#D8C1A7]">
                      الرابط عند الضغط: <code dir="ltr">{targetUrl}</code>
                    </p>
                  </div>
                </div>
              )}

              {/* STEP 4 — Smart Rule-Based Suggestions */}
              {step === 4 && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-[#F5E8DA]/70 border border-[#D8C1A7] text-xs text-[#594536]">
                    <strong className="text-[#2D1D13]">{suggestions.sourceLabel}</strong> — يمكنك تطبيق أي اقتراح بضغطة واحدة ولن يتم إرسال أي حملة تلقائياً.
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl bg-white border border-[#D8C1A7] space-y-2.5">
                      <h3 className="text-sm font-bold text-[#2D1D13]">صياغة مقترحة حسب هدف الحملة</h3>
                      <p className="text-xs"><strong>العنوان:</strong> {suggestions.suggestedTitle}</p>
                      <p className="text-xs text-[#594536]"><strong>النص:</strong> {suggestions.suggestedBody}</p>
                      <p className="text-xs text-[#765333]"><strong>CTA:</strong> {suggestions.suggestedCta}</p>
                      <button
                        type="button"
                        onClick={() => {
                          setTitle(suggestions.suggestedTitle);
                          setBodyText(suggestions.suggestedBody);
                          setCtaLabel(suggestions.suggestedCta);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#2D1D13] text-[#FAF6F0] text-xs font-bold cursor-pointer"
                      >
                        تطبيق الصياغة المقترحة
                      </button>
                    </div>

                    <div className="p-4 rounded-2xl bg-white border border-[#D8C1A7] space-y-2.5">
                      <h3 className="text-sm font-bold text-[#2D1D13]">التوقيت وفحص جودة المحتوى</h3>
                      <p className="text-xs text-[#765333]">
                        <strong>التوقيت المقترح:</strong> {suggestions.suggestedCairoTimeWindow}
                      </p>
                      <ul className="space-y-1.5 text-xs">
                        {suggestions.contentChecks.map((chk, idx) => (
                          <li
                            key={idx}
                            className={chk.ok ? "text-emerald-800" : "text-amber-800"}
                          >
                            {chk.ok ? "✓" : "⚠"} {chk.messageAr}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 5 — Schedule, Send Test & Explicit Confirmation */}
              {step === 5 && (
                <div className="space-y-5">
                  {/* Pre-Send Summary */}
                  <div className="p-4 rounded-2xl bg-white border border-[#D8C1A7] space-y-2 text-xs">
                    <h3 className="text-sm font-bold text-[#2D1D13]">ملخص الحملة قبل التنفيذ</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div><span className="text-[#594536]">الاسم:</span> <strong>{name || "—"}</strong></div>
                      <div><span className="text-[#594536]">العملاء المؤهلون:</span> <strong>{audiencePreview?.eligiblePushCustomersCount ?? 0}</strong></div>
                      <div><span className="text-[#594536]">الأجهزة:</span> <strong>{audiencePreview?.expectedDevicesCount ?? 0}</strong></div>
                      <div><span className="text-[#594536]">الرابط:</span> <code dir="ltr">{targetUrl}</code></div>
                    </div>
                    <p className="pt-2 border-t border-[#F5E8DA]">
                      <strong>العنوان:</strong> {title || "—"} • <strong>النص:</strong> {bodyText || "—"}
                    </p>
                  </div>

                  {/* Send Test Box */}
                  <div className="p-4 rounded-2xl bg-[#FAF6F0] border border-[#D8C1A7] space-y-3">
                    {recipientsError && (
                      <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                        {recipientsError}
                      </div>
                    )}
                    <div className="flex flex-wrap items-end gap-3">
                      <div className="flex-1 min-w-[200px]">
                        <label className="block text-xs font-bold text-[#2D1D13] mb-1">
                          إرسال تجربة أولاً (Send Test) لعميل تجريبي:
                        </label>
                        <select
                          value={testCustomerId}
                          onChange={(e) => setTestCustomerId(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-[#D8C1A7] bg-white text-xs"
                        >
                          {testRecipients.length === 0 ? (
                            <option value="">
                              {recipientsError
                                ? "تعذّر تحميل المشتركين (خطأ في النظام)"
                                : "لا يوجد عملاء لديهم Push نشط حالياً"}
                            </option>
                          ) : (
                            testRecipients.map((r) => (
                              <option key={r.customerId} value={r.customerId}>
                                {r.fullName} ({r.maskedPhone}) — {r.activeDevices} جهاز
                              </option>
                            ))
                          )}
                        </select>
                      </div>
                      <button
                        type="button"
                        disabled={saving || !testCustomerId}
                        onClick={() => void saveOrSendCampaign("send_test")}
                        className="px-4 py-2 rounded-xl bg-[#765333] hover:bg-[#2D1D13] text-[#FAF6F0] text-xs font-bold disabled:opacity-50 cursor-pointer"
                      >
                        إرسال تجريبي
                      </button>
                    </div>
                    {!recipientsError && testRecipients.length === 0 && (
                      <p className="text-[11px] text-[#594536]">
                        لإرسال إشعار تجريبي، يجب أن يكون لدى عميل واحد على الأقل اشتراك Push نشط.{" "}
                        <Link
                          href="/admin/notifications"
                          className="font-bold text-[#765333] underline"
                        >
                          إدارة مشتركي الإشعارات ←
                        </Link>
                      </p>
                    )}
                  </div>

                  {/* Schedule / Send Now Mode */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    {[
                      { k: "draft", label: "حفظ كمسودة", desc: "حفظ بدون إرسال" },
                      { k: "scheduled", label: "جدولة لوقت لاحق", desc: "بتوقيت القاهرة (Africa/Cairo)" },
                      { k: "send_now", label: "إرسال الآن", desc: "يتطلب تأكيداً صريحاً" },
                    ].map((m) => (
                      <button
                        key={m.k}
                        type="button"
                        onClick={() => setScheduleMode(m.k as "draft" | "scheduled" | "send_now")}
                        className={`text-right p-3.5 rounded-xl border cursor-pointer ${
                          scheduleMode === m.k
                            ? "bg-[#2D1D13] text-[#FAF6F0] border-[#2D1D13]"
                            : "bg-white text-[#2D1D13] border-[#D8C1A7]"
                        }`}
                      >
                        <p className="font-bold">{m.label}</p>
                        <p className={scheduleMode === m.k ? "text-[#D8C1A7]" : "text-[#594536]"}>
                          {m.desc}
                        </p>
                      </button>
                    ))}
                  </div>

                  {scheduleMode === "scheduled" && (
                    <div>
                      <label className="block text-xs font-bold text-[#2D1D13] mb-1">
                        تاريخ ووقت الإرسال (Africa/Cairo):
                      </label>
                      <input
                        type="datetime-local"
                        value={scheduledLocal}
                        onChange={(e) => setScheduledLocal(e.target.value)}
                        className="px-3.5 py-2 rounded-xl border border-[#D8C1A7] bg-white text-sm"
                      />
                    </div>
                  )}

                  {scheduleMode === "send_now" && (
                    <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={confirmSendChecked}
                        onChange={(e) => setConfirmSendChecked(e.target.checked)}
                        className="mt-0.5"
                      />
                      <span>
                        أؤكد مراجعة الجمهور والمحتوى وأرغب في إرسال هذه الحملة الآن إلى{" "}
                        <strong>{audiencePreview?.eligiblePushCustomersCount ?? 0}</strong> عميل (
                        <strong>{audiencePreview?.expectedDevicesCount ?? 0}</strong> جهاز نشط).
                      </span>
                    </label>
                  )}
                </div>
              )}
            </div>

            {/* Footer Navigation */}
            <div className="px-6 py-4 bg-white border-t border-[#D8C1A7] flex items-center justify-between">
              <button
                type="button"
                disabled={step === 1}
                onClick={() => setStep((s) => Math.max(1, s - 1) as 1 | 2 | 3 | 4 | 5)}
                className="px-4 py-2 rounded-xl bg-[#F5E8DA] text-[#2D1D13] text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                السابق
              </button>

              {step < 5 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.min(5, s + 1) as 1 | 2 | 3 | 4 | 5)}
                  className="px-5 py-2 rounded-xl bg-[#2D1D13] text-[#FAF6F0] text-xs font-bold cursor-pointer"
                >
                  التالي ←
                </button>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void saveOrSendCampaign(scheduleMode)}
                  className="px-5 py-2.5 rounded-xl bg-[#2D1D13] hover:bg-[#765333] text-[#FAF6F0] text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  {saving
                    ? "جاري التنفيذ..."
                    : scheduleMode === "send_now"
                    ? "تأكيد وإرسال الحملة الآن"
                    : scheduleMode === "scheduled"
                    ? "حفظ وجدولة الحملة"
                    : "حفظ كمسودة"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Campaign Detail Analytics Drawer */}
      {(detail || detailLoading) && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-end">
          <div className="w-full max-w-lg bg-[#FAF6F0] h-full overflow-y-auto p-6 space-y-5 shadow-2xl border-r border-[#D8C1A7]">
            <div className="flex items-center justify-between border-b border-[#D8C1A7] pb-3">
              <h2 className="text-lg font-extrabold text-[#2D1D13]">تقرير أداء الحملة</h2>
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
                <div className="p-4 rounded-2xl bg-white border border-[#D8C1A7] space-y-1.5">
                  <p className="font-extrabold text-[#2D1D13]">{detail.campaign.name}</p>
                  <p className="text-xs font-bold text-[#765333]">{detail.campaign.title}</p>
                  <p className="text-xs text-[#594536]">{detail.campaign.body}</p>
                </div>

                {/* Delivery Lifecycle — honest status separation */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-white border border-[#D8C1A7]">
                    <span className="text-[#594536] block">Queued</span>
                    <strong className="text-lg text-[#2D1D13]">{detail.deliveryStats.queued}</strong>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-[#D8C1A7]">
                    <span className="text-[#594536] block">Attempted</span>
                    <strong className="text-lg text-[#2D1D13]">{detail.deliveryStats.attempted}</strong>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                    <span className="text-emerald-800 block">Accepted (Push)</span>
                    <strong className="text-lg text-emerald-950">{detail.deliveryStats.accepted}</strong>
                  </div>
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200">
                    <span className="text-red-700 block">Failed</span>
                    <strong className="text-lg text-red-900">{detail.deliveryStats.failed}</strong>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F5E8DA] border border-[#B99A79]">
                    <span className="text-[#594536] block">Clicked ({detail.clickRate}%)</span>
                    <strong className="text-lg text-[#2D1D13]">{detail.deliveryStats.clicked}</strong>
                  </div>
                  <div className="p-3 rounded-xl bg-stone-100 border border-stone-200">
                    <span className="text-stone-600 block">Closed</span>
                    <strong className="text-lg text-stone-800">{detail.deliveryStats.closed}</strong>
                  </div>
                </div>

                {/* Attributed Orders */}
                <div className="p-4 rounded-2xl bg-white border border-[#D8C1A7] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#2D1D13]">
                      الطلبات المنسوبة المؤكدة ({detail.attributedOrders.length})
                    </h3>
                    <span className="text-xs font-bold text-[#765333]">
                      {detail.attributedRevenue} ج.م
                    </span>
                  </div>
                  {detail.attributedOrders.length === 0 ? (
                    <p className="text-xs text-[#594536]">لا توجد طلبات منسوبة لهذه الحملة بعد.</p>
                  ) : (
                    <ul className="divide-y divide-[#F5E8DA] text-xs">
                      {detail.attributedOrders.map((o) => (
                        <li key={o.id} className="py-2 flex items-center justify-between">
                          <span className="font-mono font-bold text-[#2D1D13]">{o.order_number}</span>
                          <span>{Number(o.total ?? o.subtotal)} ج.م</span>
                        </li>
                      ))}
                    </ul>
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
