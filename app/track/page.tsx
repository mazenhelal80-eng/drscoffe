"use client";

// ==============================================================================
// DR's Coffee — Customer Order Tracking Page
// File: app/track/page.tsx
// Displays real-time status and verified snapshot details for customer orders.
// ==============================================================================

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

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
    if (!num.trim() || !tok.trim()) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/orders/track?orderNumber=${encodeURIComponent(num.trim())}&token=${encodeURIComponent(tok.trim())}`);
      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.message || "تعذر العثور على بيانات الطلب.");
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
    <div className="min-h-screen bg-bg-primary pb-24">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Breadcrumb */}
        <nav aria-label="مسار التنقل" className="mb-6 text-xs sm:text-sm text-palette-latte">
          <ol className="flex items-center gap-2">
            <li>
              <Link href="/" className="hover:text-palette-dark-espresso transition-colors">
                الرئيسية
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
          <h1 className="text-2xl sm:text-3xl font-bold text-palette-dark-espresso">
            متابعة حالة طلبك
          </h1>
          <p className="text-xs sm:text-sm text-palette-roasted-brown mt-1">
            تابع مراحل تجهيز وتوصيل قهوتك طازجة من فرع DR&apos;s Coffee في مدينة السادات.
          </p>
        </div>

        {/* Lookup Card if no token or to search another order */}
        {(!data || error) && (
          <div className="bg-surface-raised rounded-2xl border border-border-default p-6 sm:p-8 mb-8 shadow-warm-xs">
            <h2 className="text-base font-bold text-palette-dark-espresso mb-4">
              إدخال بيانات التتبع
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                fetchTracking(orderNumber, token);
              }}
              className="space-y-4"
            >
              <div>
                <label htmlFor="order-num" className="block text-xs font-bold text-palette-dark-espresso mb-1">
                  رقم الطلب (مثال: DRS-202611-0001)
                </label>
                <input
                  id="order-num"
                  type="text"
                  dir="ltr"
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  placeholder="DRS-202611-0001"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-border-default bg-surface-base text-sm text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palette-coffee-brown"
                />
              </div>

              <div>
                <label htmlFor="track-token" className="block text-xs font-bold text-palette-dark-espresso mb-1">
                  رمز التتبع السري (تم حفظه عند إتمام الطلب)
                </label>
                <input
                  id="track-token"
                  type="text"
                  dir="ltr"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="رمز التتبع"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-border-default bg-surface-base text-sm text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palette-coffee-brown"
                />
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                  <span>⚠</span>
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-palette-coffee-brown text-palette-soft-cream font-bold text-sm hover:bg-palette-dark-espresso shadow-warm-xs transition-colors disabled:opacity-50"
              >
                {loading ? "جاري البحث..." : "استعلام عن الطلب"}
              </button>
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
                </div>
                <div className="sm:text-left">
                  <span className="text-[11px] font-bold text-palette-latte block mb-1">
                    تاريخ الطلب
                  </span>
                  <span className="text-xs sm:text-sm text-palette-roasted-brown">
                    {new Date(data.createdAt).toLocaleString("ar-EG")}
                  </span>
                </div>
              </div>

              {/* Status Timeline */}
              {data.status === "cancelled" ? (
                <div className="my-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-center">
                  <div className="text-base font-bold mb-1">تم إلغاء هذا الطلب</div>
                  <p className="text-xs text-red-600">
                    تم إلغاء الطلب من قبل إدارة الفرع أو بناءً على اتصالك الهاتفي.
                  </p>
                </div>
              ) : (
                <div className="my-8">
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
                    {STATUS_STEPS.map((step, idx) => {
                      const isCompleted = idx <= currentStep;
                      const isCurrent = idx === currentStep;
                      return (
                        <div
                          key={step.key}
                          className={`relative p-3 rounded-xl border transition-all text-center ${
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
              <div className="p-4 rounded-xl bg-palette-warm-beige/30 border border-palette-coffee-brown/20 text-xs text-palette-dark-espresso space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <span>ℹ</span>
                  <span>طريقة الدفع ومصاريف التوصيل:</span>
                </div>
                <p className="text-palette-roasted-brown leading-relaxed">
                  طريقة الدفع: <strong>الدفع نقداً عند الاستلام (COD) فقط</strong>.
                  {!data.deliveryFeeConfirmed ? (
                    <span className="block text-amber-800 mt-1">
                      مصاريف التوصيل داخل السادات: <strong>بانتظار التأكيد الهاتفي من المتجر</strong>.
                    </span>
                  ) : (
                    <span className="block text-emerald-800 mt-1">
                      تم تأكيد مصاريف التوصيل: <strong>{data.deliveryFee} جنيه</strong> | حالة الدفع: <strong>{data.paymentStatus === "collected" ? "تم التحصيل" : "مستحق عند الاستلام"}</strong>
                    </span>
                  )}
                </p>
              </div>
            </div>

            {/* Order Items Snapshot */}
            <div className="bg-surface-raised rounded-2xl border border-border-default p-6 sm:p-8 shadow-warm-xs">
              <h3 className="text-base font-bold text-palette-dark-espresso pb-3 mb-4 border-b border-border-subtle">
                أصناف الطلب ({data.items.length})
              </h3>
              <div className="divide-y divide-border-subtle">
                {data.items.map((item) => (
                  <div key={item.id} className="py-3 flex items-center justify-between text-xs sm:text-sm">
                    <div>
                      <div className="font-bold text-palette-dark-espresso">
                        {item.product_name_ar_snapshot}
                      </div>
                      <div className="text-[11px] text-palette-latte">
                        {item.variant_label_ar_snapshot} × {item.quantity}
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
                  <span>مصاريف التوصيل (السادات):</span>
                  <span>
                    {data.deliveryFeeConfirmed
                      ? `${data.deliveryFee} جنيه`
                      : "تُحدد بالاتصال الهاتفي"}
                  </span>
                </div>
                <div className="flex justify-between text-base font-black text-palette-dark-espresso pt-2 border-t border-border-subtle">
                  <span>الإجمالي:</span>
                  <span>
                    {data.deliveryFeeConfirmed && data.total !== null
                      ? `${data.total} جنيه`
                      : `${data.subtotal} جنيه (بدون التوصيل)`}
                  </span>
                </div>
              </div>
            </div>

            {/* Store Contact & Cancellation Policy */}
            <div className="p-4 rounded-xl bg-surface-base border border-border-subtle text-center text-xs text-palette-latte space-y-1">
              <p>
                لأي استفسار أو لطلب إلغاء الطلب، يرجى التواصل هاتفياً مع فرع مدينة السادات.
              </p>
              <p className="font-semibold text-palette-dark-espresso">
                خدمة العملاء: 01012345678 (متاح طوال ساعات العمل)
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-palette-latte">جاري التحميل...</div>}>
      <TrackingContent />
    </Suspense>
  );
}
