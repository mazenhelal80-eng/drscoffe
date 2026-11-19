"use client";

// ==============================================================================
// DR's Coffee — Customer Order Tracking Page
// File: app/track/page.tsx
// Displays real-time status and verified snapshot details for customer orders.
// ==============================================================================

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BRAND_INFO } from "@/lib/constants/navigation";
import { ContinueExploring } from "@/components/shared/ContinueExploring";

interface TrackingOrderItem {
  id: string;
  product_name_ar_snapshot: string;
  product_name_en_snapshot: string;
  variant_label_ar_snapshot: string;
  unit_price_snapshot: number;
  quantity: number;
  line_total: number;
}

interface TrackingData {
  orderNumber: string;
  status: string;
  customerName: string;
  maskedPhone: string;
  deliveryAddress: string;
  deliveryNotes: string | null;
  paymentMethod: string;
  paymentStatus: string;
  subtotal: number;
  deliveryFee: number | null;
  deliveryFeeConfirmed: boolean;
  total: number | null;
  createdAt: string;
  items: TrackingOrderItem[];
}

const STATUS_STEPS = [
  { key: "pending_review", label: "قيد المراجعة", desc: "بانتظار تأكيد الفرع هاتفياً" },
  { key: "confirmed", label: "تم التأكيد", desc: "تم تأكيد الطلب ومصاريف التوصيل" },
  { key: "preparing", label: "جاري التحضير", desc: "يتم طحن وتعبئة البن طازجاً" },
  { key: "out_for_delivery", label: "مع المندوب", desc: "في الطريق إلى عنوانك بالسادات" },
  { key: "delivered", label: "تم التسليم", desc: "تم استلام الطلب بالهناء والشفاء" },
];

function TrackingContent() {
  const searchParams = useSearchParams();
  const initialOrderNumber = searchParams.get("orderNumber") || "";
  const initialToken = searchParams.get("token") || "";

  const [orderNumber, setOrderNumber] = useState(initialOrderNumber);
  const [token, setToken] = useState(initialToken);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<TrackingData | null>(null);

  const fetchTracking = async (num: string, tok: string) => {
    const cleanNum = num.trim();
    const cleanTok = tok.trim();

    if (!cleanNum) {
      setError("يرجى إدخال رقم الطلب (مثال: DRS-202611-0001).");
      return;
    }

    if (!cleanTok) {
      setError("يرجى إدخال رمز التتبع السري الذي ظهر لك عند تأكيد الطلب.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch(
        `/api/orders/track?orderNumber=${encodeURIComponent(cleanNum)}&token=${encodeURIComponent(cleanTok)}`
      );
      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.message || "تعذر العثور على بيانات الطلب. تأكد من صحة رقم الطلب ورمز التتبع.");
      }

      setData(result.order);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "حدث خطأ أثناء تحميل بيانات التتبع.";
      setError(msg);
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialOrderNumber && initialToken) {
      fetchTracking(initialOrderNumber, initialToken);
    }
  }, [initialOrderNumber, initialToken]);

  const getStepIndex = (status: string) => {
    if (status === "cancelled") return -1;
    return STATUS_STEPS.findIndex((s) => s.key === status);
  };

  const currentStep = data ? getStepIndex(data.status) : 0;

  return (
    <div className="min-h-screen bg-bg-primary">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16">
        {/* Breadcrumb */}
        <nav aria-label="مسار التنقل" className="mb-6 text-xs sm:text-sm text-palette-latte">
          <ol className="flex items-center gap-2">
            <li>
              <Link href="/" className="hover:text-palette-dark-espresso transition-colors">
                الرئيسية
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href="/shop" className="hover:text-palette-dark-espresso transition-colors">
                المتجر
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="font-semibold text-palette-dark-espresso" aria-current="page">
              تتبع الطلب
            </li>
          </ol>
        </nav>

        {/* Page Title */}
        <div className="mb-8 pb-4 border-b border-border-default/80">
          <span className="text-xs font-bold text-palette-coffee-brown uppercase tracking-wider block mb-1">
            خدمة تتبع الطلبات
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-palette-dark-espresso">
            متابعة حالة طلبك مباشرة
          </h1>
          <p className="text-xs sm:text-sm text-palette-roasted-brown mt-1.5 leading-relaxed">
            تابع مراحل تجهيز وتوصيل قهوتك طازجة من فرع DR&apos;s Coffee بمول تروفال في مدينة السادات.
          </p>
        </div>

        {/* Lookup Card if no data loaded or to query another order */}
        {(!data || error) && (
          <div className="bg-surface-raised rounded-2xl border border-border-default p-6 sm:p-8 mb-8 shadow-warm-xs">
            <div className="flex items-center gap-3 mb-4">
              <span className="w-9 h-9 rounded-xl bg-palette-warm-beige/70 text-palette-coffee-brown flex items-center justify-center font-bold text-base">
                🔍
              </span>
              <div>
                <h2 className="text-base font-bold text-palette-dark-espresso">
                  استعلام عن حالة الطلب
                </h2>
                <p className="text-xs text-palette-roasted-brown">
                  أدخل رقم الطلب ورمز التتبع السري الذي تم تزويدك به فور إتمام الشراء.
                </p>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                fetchTracking(orderNumber, token);
              }}
              className="space-y-4"
            >
              <div>
                <label htmlFor="order-num" className="block text-xs font-bold text-palette-dark-espresso mb-1">
                  رقم الطلب (Order Number)
                </label>
                <input
                  id="order-num"
                  type="text"
                  dir="ltr"
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  placeholder="DRS-202611-0001"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-border-default bg-surface-base text-sm text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palette-coffee-brown font-mono"
                />
                <span className="text-[11px] text-palette-latte mt-1 block">
                  يبدأ عادة بـ DRS متبوعاً بسنة وشهر الطلب ورقم مسلسل.
                </span>
              </div>

              <div>
                <label htmlFor="track-token" className="block text-xs font-bold text-palette-dark-espresso mb-1">
                  رمز التتبع السري (Tracking Token)
                </label>
                <input
                  id="track-token"
                  type="text"
                  dir="ltr"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="رمز الأمان السري"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-border-default bg-surface-base text-sm text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palette-coffee-brown font-mono"
                />
                <span className="text-[11px] text-palette-latte mt-1 block">
                  يحمي خصوصية بياناتك وعنوانك؛ تم حفظه وإظهاره لك فور الضغط على تأكيد الطلب.
                </span>
              </div>

              {error && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                  <span className="text-sm shrink-0">⚠</span>
                  <div className="leading-relaxed">
                    <strong className="block mb-0.5">تعذر العثور على الطلب:</strong>
                    {error}
                  </div>
                </div>
              )}

              <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full sm:w-auto px-7 py-3 rounded-xl bg-palette-coffee-brown text-palette-soft-cream font-bold text-sm hover:bg-palette-dark-espresso shadow-warm-xs transition-colors disabled:opacity-50"
                >
                  {loading ? "جاري التحقق والاستعلام..." : "استعلام عن الطلب ⭢"}
                </button>

                <a
                  href={`${BRAND_INFO.whatsappUrl}?text=${encodeURIComponent("مرحباً، أود الاستفسار عن حالة طلبي في مدينة السادات.")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto px-5 py-3 rounded-xl bg-surface-raised border border-border-default hover:border-emerald-600/40 text-xs font-bold text-emerald-800 flex items-center justify-center gap-1.5 transition-colors"
                >
                  <span>💬</span>
                  <span>فقدت رمز التتبع؟ استفسر عبر واتساب</span>
                </a>
              </div>
            </form>
          </div>
        )}

        {/* Tracking Details View */}
        {data && (
          <div className="space-y-6">
            {/* Header Status Card */}
            <div className="bg-surface-raised rounded-2xl border border-border-default p-6 sm:p-8 shadow-warm-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border-subtle">
                <div>
                  <span className="text-[11px] font-bold text-palette-latte uppercase tracking-wider block mb-1">
                    رقم الطلب
                  </span>
                  <div className="text-xl sm:text-2xl font-black text-palette-dark-espresso font-mono" dir="ltr">
                    {data.orderNumber}
                  </div>
                  <span className="text-xs text-palette-roasted-brown mt-0.5 block">
                    العميل: <strong className="text-palette-dark-espresso">{data.customerName}</strong> ({data.maskedPhone})
                  </span>
                </div>
                <div className="sm:text-left">
                  <span className="text-[11px] font-bold text-palette-latte block mb-1">
                    تاريخ وتوقيت الطلب
                  </span>
                  <span className="text-xs sm:text-sm font-medium text-palette-roasted-brown">
                    {new Date(data.createdAt).toLocaleString("ar-EG")}
                  </span>
                  <button
                    onClick={() => setData(null)}
                    className="block text-[11px] text-palette-coffee-brown hover:underline mt-2 sm:mr-auto"
                  >
                    استعلام عن طلب آخر ←
                  </button>
                </div>
              </div>

              {/* Status Timeline */}
              {data.status === "cancelled" ? (
                <div className="my-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-center">
                  <div className="text-base font-bold mb-1">تم إلغاء هذا الطلب</div>
                  <p className="text-xs text-red-600 leading-relaxed">
                    تم إلغاء الطلب بناءً على اتصالك الهاتفي أو لم يتعذر تأكيد العنوان من قبل إدارة فرع السادات.
                  </p>
                </div>
              ) : (
                <div className="my-8">
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-3.5">
                    {STATUS_STEPS.map((step, idx) => {
                      const isCompleted = idx <= currentStep;
                      const isCurrent = idx === currentStep;
                      return (
                        <div
                          key={step.key}
                          className={`relative p-3.5 rounded-xl border transition-all text-center ${
                            isCurrent
                              ? "bg-palette-warm-beige/40 border-palette-coffee-brown shadow-warm-xs"
                              : isCompleted
                              ? "bg-palette-cream/40 border-emerald-500/40 text-emerald-800"
                              : "bg-surface-base border-border-subtle opacity-50"
                          }`}
                        >
                          <div
                            className={`w-7 h-7 mx-auto mb-2 rounded-full flex items-center justify-center text-xs font-bold ${
                              isCurrent
                                ? "bg-palette-coffee-brown text-palette-soft-cream ring-4 ring-palette-coffee-brown/20 animate-pulse"
                                : isCompleted
                                ? "bg-emerald-600 text-white"
                                : "bg-palette-latte/30 text-palette-dark-espresso"
                            }`}
                          >
                            {isCompleted && !isCurrent ? "✓" : idx + 1}
                          </div>
                          <div className="text-xs font-bold mb-0.5">{step.label}</div>
                          <div className="text-[10px] text-palette-roasted-brown line-clamp-2">
                            {step.desc}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Delivery & Payment Note */}
              <div className="p-4 rounded-xl bg-palette-warm-beige/30 border border-palette-coffee-brown/20 text-xs text-palette-dark-espresso space-y-1.5">
                <div className="font-bold flex items-center gap-1.5">
                  <span>ℹ</span>
                  <span>العنوان ومصاريف التوصيل والدفع:</span>
                </div>
                <div className="text-palette-roasted-brown leading-relaxed space-y-1">
                  <div>
                    العنوان المسجل: <strong>{data.deliveryAddress}</strong>
                    {data.deliveryNotes && ` (${data.deliveryNotes})`}
                  </div>
                  <div>
                    طريقة الدفع: <strong>الدفع نقداً عند الاستلام (COD) فقط</strong>.
                  </div>
                  {!data.deliveryFeeConfirmed ? (
                    <div className="text-amber-800 font-medium">
                      مصاريف التوصيل: <strong>بانتظار التأكيد الهاتفي من المتجر</strong>.
                    </div>
                  ) : (
                    <div className="text-emerald-800 font-medium">
                      تم تأكيد مصاريف التوصيل: <strong>{data.deliveryFee} جنيه</strong> | حالة التحصيل: <strong>{data.paymentStatus === "collected" ? "تم التحصيل بنجاح" : "مستحق عند التسليم"}</strong>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Order Items Snapshot */}
            <div className="bg-surface-raised rounded-2xl border border-border-default p-6 sm:p-8 shadow-warm-xs">
              <h3 className="text-base font-bold text-palette-dark-espresso pb-3 mb-4 border-b border-border-subtle">
                أصناف الطلب المحجوزة ({data.items.length})
              </h3>
              <div className="divide-y divide-border-subtle">
                {data.items.map((item) => (
                  <div key={item.id} className="py-3 flex items-center justify-between text-xs sm:text-sm">
                    <div>
                      <div className="font-bold text-palette-dark-espresso">
                        {item.product_name_ar_snapshot}
                      </div>
                      <div className="text-[11px] text-palette-latte">
                        {item.variant_label_ar_snapshot} × {item.quantity} ({item.unit_price_snapshot} ج.م للعبوة)
                      </div>
                    </div>
                    <div className="font-bold text-palette-dark-espresso">
                      {item.line_total} جنيه
                    </div>
                  </div>
                ))}
              </div>

              {/* Financial Totals */}
              <div className="mt-4 pt-4 border-t border-border-default space-y-2 text-xs sm:text-sm">
                <div className="flex justify-between text-palette-roasted-brown">
                  <span>مجموع البن:</span>
                  <span className="font-bold text-palette-dark-espresso">{data.subtotal} جنيه</span>
                </div>
                <div className="flex justify-between text-palette-roasted-brown">
                  <span>مصاريف التوصيل داخل السادات:</span>
                  <span>
                    {data.deliveryFeeConfirmed
                      ? `${data.deliveryFee} جنيه`
                      : "تُحدد بالاتصال الهاتفي من المتجر"}
                  </span>
                </div>
                <div className="flex justify-between text-base font-black text-palette-dark-espresso pt-2 border-t border-border-subtle">
                  <span>الإجمالي المستحق:</span>
                  <span>
                    {data.deliveryFeeConfirmed && data.total !== null
                      ? `${data.total} جنيه`
                      : `${data.subtotal} جنيه + مصاريف التوصيل`}
                  </span>
                </div>
              </div>
            </div>

            {/* Store Contact & Cancellation Action */}
            <div className="p-5 rounded-2xl bg-surface-raised border border-border-default flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-center sm:text-right">
                <h4 className="text-xs sm:text-sm font-bold text-palette-dark-espresso mb-1">
                  هل تحتاج لتعديل عنوانك أو الاستفسار هاتفياً؟
                </h4>
                <p className="text-[11px] sm:text-xs text-palette-roasted-brown">
                  خدمة عملاء فرع تروفال مول متاحة يومياً: {BRAND_INFO.phoneFormatted}
                </p>
              </div>

              <div className="flex items-center gap-2.5 w-full sm:w-auto">
                <a
                  href={`tel:${BRAND_INFO.phone}`}
                  className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-surface-base border border-border-default hover:bg-white text-xs font-bold text-palette-dark-espresso text-center transition-colors"
                >
                  اتصال هاتفياً 📞
                </a>
                <a
                  href={`${BRAND_INFO.whatsappUrl}?text=${encodeURIComponent(`مرحباً DR's Coffee، أستفسر بخصوص طلبي رقم ${data.orderNumber}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#20ba59] text-white text-xs font-bold text-center transition-colors shadow-xs"
                >
                  واتساب الطلب 💬
                </a>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Contextual Navigation / Continue Exploring */}
      <ContinueExploring
        preset="track"
        title="واصل رحلتك مع DR's Coffee"
        subtitle="اطلع على سياسة التوصيل الكاملة أو استكشف أصنافاً وتوليفات بن إضافية."
      />
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="p-16 text-center text-sm text-palette-latte">جاري تحميل صفحة التتبع...</div>}>
      <TrackingContent />
    </Suspense>
  );
}
