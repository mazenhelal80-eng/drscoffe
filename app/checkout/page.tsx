"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useCart } from "@/lib/context/CartContext";
import { formatPrice, WEIGHT_OPTIONS } from "@/lib/data/products";

interface FormErrors {
  name?: string;
  phone?: string;
  address?: string;
}

export default function CheckoutPage() {
  const { items, totalCount, subtotal, isHydrated, clearCart } = useCart();

  // Form Fields
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");

  // Validation & Submission States
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [isBoundaryModalOpen, setIsBoundaryModalOpen] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderNumber: string;
    trackingToken: string;
    subtotal: number;
    status: string;
  } | null>(null);
  const [submittedData, setSubmittedData] = useState<{
    name: string;
    phone: string;
    address: string;
    notes: string;
    subtotal: number;
    count: number;
  } | null>(null);

  const getWeightLabel = (key: string) => {
    const found = WEIGHT_OPTIONS.find((w) => w.key === key);
    return found ? found.label : key;
  };

  const validatePhone = (input: string): boolean => {
    // Egyptian phone numbers: 010, 011, 012, 015 followed by 8 digits (total 11 digits)
    // Also tolerate +20 or 0020 prefix
    const clean = input.replace(/[\s-]/g, "");
    const egyptianRegex = /^(?:(?:\+?20)|(?:0020))?(01[0125][0-9]{8})$/;
    return egyptianRegex.test(clean);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: FormErrors = {};

    if (!name.trim()) {
      newErrors.name = "يرجى كتابة الاسم بالكامل.";
    } else if (name.trim().length < 3) {
      newErrors.name = "الاسم يجب أن يحتوي على 3 أحرف على الأقل.";
    }

    if (!phone.trim()) {
      newErrors.phone = "يرجى إدخال رقم الهاتف المحمول.";
    } else if (!validatePhone(phone.trim())) {
      newErrors.phone =
        "يرجى إدخال رقم محمول مصري صحيح (11 رقماً يبدأ بـ 010 أو 011 أو 012 أو 015).";
    }

    if (!address.trim()) {
      newErrors.address = "يرجى إدخال عنوان التوصيل بالتفصيل في مدينة السادات.";
    } else if (address.trim().length < 5) {
      newErrors.address = "يرجى كتابة عنوان أوضح (مثال: المنطقة السكنية، رقم العمارة أو المعلم المميز).";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setSubmissionError(null);
    setIsSubmitting(true);

    const payload = {
      customerName: name.trim(),
      customerPhone: phone.trim(),
      deliveryAddress: address.trim(),
      deliveryNotes: notes.trim() || null,
      items: items.map((it) => ({
        productId: it.productId,
        variantKey: it.weight,
        quantity: it.quantity,
      })),
    };

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await res.json();

      if (res.ok && result.success && result.order) {
        setConfirmedOrder({
          orderNumber: result.order.orderNumber,
          trackingToken: result.order.trackingToken,
          subtotal: result.order.subtotal,
          status: result.order.status,
        });
        setSubmittedData({
          name: name.trim(),
          phone: phone.trim(),
          address: address.trim(),
          notes: notes.trim(),
          subtotal,
          count: totalCount,
        });
        setIsBoundaryModalOpen(true);
        clearCart();
      } else {
        // If database keys are pending in current environment
        if (result.error === "DATABASE_NOT_CONFIGURED") {
          setConfirmedOrder(null);
          setSubmittedData({
            name: name.trim(),
            phone: phone.trim(),
            address: address.trim(),
            notes: notes.trim(),
            subtotal,
            count: totalCount,
          });
          setIsBoundaryModalOpen(true);
        } else {
          setSubmissionError(result.message || "حدث خطأ أثناء إرسال الطلب. يرجى المحاولة مرة أخرى.");
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "تعذر الاتصال بالخادم. يرجى المحاولة لاحقاً.";
      setSubmissionError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-primary pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 pt-8">
        {/* Breadcrumb Navigation */}
        <nav aria-label="مسار التنقل" className="mb-6 text-xs sm:text-sm text-palette-latte">
          <ol className="flex items-center gap-2">
            <li>
              <Link href="/" className="hover:text-palette-dark-espresso transition-colors">
                الرئيسية
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href="/cart" className="hover:text-palette-dark-espresso transition-colors">
                سلة المشتريات
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="font-semibold text-palette-dark-espresso" aria-current="page">
              إتمام الطلب
            </li>
          </ol>
        </nav>

        {/* Page Title */}
        <div className="mb-8 pb-4 border-b border-border-default/80">
          <h1 className="text-2xl sm:text-3xl font-bold text-palette-dark-espresso">
            إتمام الطلب والتوصيل
          </h1>
          <p className="text-xs sm:text-sm text-palette-roasted-brown mt-1">
            يرجى إدخال بيانات التوصيل داخل مدينة السادات لتأكيد استلام طلبك.
          </p>
        </div>

        {/* Empty Cart Guard */}
        {!isHydrated || items.length === 0 ? (
          <div className="bg-surface-raised rounded-2xl border border-border-default p-8 sm:p-14 text-center max-w-lg mx-auto shadow-warm-xs my-8 space-y-5">
            <div className="w-16 h-16 rounded-full bg-palette-warm-beige/50 text-palette-latte flex items-center justify-center mx-auto shadow-inner">
              <svg className="w-8 h-8 text-palette-coffee-brown/60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 01-8 0" />
              </svg>
            </div>
            <div className="space-y-2">
              <h2 className="text-lg font-bold text-palette-dark-espresso">
                سلة المشتريات فارغة
              </h2>
              <p className="text-xs sm:text-sm text-palette-roasted-brown leading-relaxed">
                لا يمكنك متابعة إتمام الطلب بدون وجود منتجات في سلتك. اختر قهوتك المفضلة أولاً!
              </p>
            </div>
            <Link
              href="/shop"
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-palette-coffee-brown text-palette-soft-cream font-bold text-xs sm:text-sm hover:bg-palette-dark-espresso shadow-warm-xs transition-colors"
            >
              الذهاب إلى المتجر
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Customer Details Form (7 cols) */}
            <div className="lg:col-span-7">
              <div className="bg-surface-raised rounded-2xl border border-border-default/80 p-6 sm:p-8 shadow-warm-xs">
                <h2 className="text-lg font-bold text-palette-dark-espresso pb-4 mb-6 border-b border-border-subtle flex items-center gap-2">
                  <svg className="w-5 h-5 text-palette-coffee-brown" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  <span>بيانات التوصيل للعميل</span>
                </h2>

                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  {/* Customer Name */}
                  <div>
                    <label
                      htmlFor="customer-name"
                      className="block text-xs sm:text-sm font-bold text-palette-dark-espresso mb-1.5"
                    >
                      الاسم بالكامل <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="customer-name"
                      name="name"
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                      }}
                      placeholder="مثال: د. محمد أحمد"
                      data-testid="input-customer-name"
                      className={`w-full px-4 py-3 rounded-xl border bg-surface-base text-palette-dark-espresso text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 ${
                        errors.name
                          ? "border-red-500 focus-visible:ring-red-400 bg-red-50/20"
                          : "border-border-default focus-visible:ring-palette-coffee-brown"
                      }`}
                    />
                    {errors.name && (
                      <p data-testid="error-customer-name" className="text-xs text-red-600 mt-1.5 flex items-center gap-1">
                        <span>⚠</span>
                        <span>{errors.name}</span>
                      </p>
                    )}
                  </div>

                  {/* Customer Phone */}
                  <div>
                    <label
                      htmlFor="customer-phone"
                      className="block text-xs sm:text-sm font-bold text-palette-dark-espresso mb-1.5"
                    >
                      رقم الهاتف المحمول (مصر) <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="customer-phone"
                      name="phone"
                      type="tel"
                      dir="ltr"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                      }}
                      placeholder="01012345678"
                      data-testid="input-customer-phone"
                      className={`w-full px-4 py-3 rounded-xl border bg-surface-base text-palette-dark-espresso text-sm text-right transition-colors focus-visible:outline-none focus-visible:ring-2 ${
                        errors.phone
                          ? "border-red-500 focus-visible:ring-red-400 bg-red-50/20"
                          : "border-border-default focus-visible:ring-palette-coffee-brown"
                      }`}
                    />
                    {errors.phone ? (
                      <p data-testid="error-customer-phone" className="text-xs text-red-600 mt-1.5 flex items-center gap-1">
                        <span>⚠</span>
                        <span>{errors.phone}</span>
                      </p>
                    ) : (
                      <p className="text-[11px] text-palette-latte mt-1">
                        سيتم التواصل معك هاتفياً أو عبر واتساب لتأكيد الطلب وموعد التوصيل.
                      </p>
                    )}
                  </div>

                  {/* Delivery Address in Sadat City */}
                  <div>
                    <label
                      htmlFor="delivery-address"
                      className="block text-xs sm:text-sm font-bold text-palette-dark-espresso mb-1.5"
                    >
                      عنوان التوصيل بالتفصيل (مدينة السادات) <span className="text-red-600">*</span>
                    </label>
                    <textarea
                      id="delivery-address"
                      name="address"
                      rows={3}
                      value={address}
                      onChange={(e) => {
                        setAddress(e.target.value);
                        if (errors.address) setErrors((prev) => ({ ...prev, address: undefined }));
                      }}
                      placeholder="المنطقة أو الحي، رقم العمارة أو الفيلا، الشقة أو معلم مميز في مدينة السادات..."
                      data-testid="input-delivery-address"
                      className={`w-full px-4 py-3 rounded-xl border bg-surface-base text-palette-dark-espresso text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 ${
                        errors.address
                          ? "border-red-500 focus-visible:ring-red-400 bg-red-50/20"
                          : "border-border-default focus-visible:ring-palette-coffee-brown"
                      }`}
                    />
                    {errors.address && (
                      <p data-testid="error-delivery-address" className="text-xs text-red-600 mt-1.5 flex items-center gap-1">
                        <span>⚠</span>
                        <span>{errors.address}</span>
                      </p>
                    )}
                  </div>

                  {/* Delivery Notes (Optional) */}
                  <div>
                    <label
                      htmlFor="delivery-notes"
                      className="block text-xs sm:text-sm font-bold text-palette-dark-espresso mb-1.5"
                    >
                      ملاحظات خاصة بالتوصيل أو درجة الطحن (اختياري)
                    </label>
                    <textarea
                      id="delivery-notes"
                      name="notes"
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="أي تعليمات للمندوب أو توضيح لدرجة الطحن المفضلة إذا كنت ترغب في بن مطحون..."
                      data-testid="input-delivery-notes"
                      className="w-full px-4 py-3 rounded-xl border border-border-default bg-surface-base text-palette-dark-espresso text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palette-coffee-brown transition-colors"
                    />
                  </div>

                  {/* Payment Method Notice Box */}
                  <div className="pt-2">
                    <span className="block text-xs sm:text-sm font-bold text-palette-dark-espresso mb-2">
                      طريقة الدفع المتاحة:
                    </span>
                    <div className="p-4 rounded-xl border-2 border-palette-coffee-brown/30 bg-palette-warm-beige/30 flex items-start gap-3">
                      <div className="w-5 h-5 rounded-full border-4 border-palette-coffee-brown bg-surface-base mt-0.5 shrink-0" />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-palette-dark-espresso">
                            الدفع عند الاستلام (Cash on Delivery)
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-palette-coffee-brown text-palette-soft-cream">
                            الوحيدة المعتمدة
                          </span>
                        </div>
                        <p className="text-xs text-palette-roasted-brown mt-1 leading-relaxed">
                          يتم سداد قيمة المنتجات ورسوم التوصيل نقداً عند استلام طلبك من مندوب التوصيل في عنوانك.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Submission Error Banner */}
                  {submissionError && (
                    <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                      <span className="text-base">⚠</span>
                      <span>{submissionError}</span>
                    </div>
                  )}

                  {/* Submit Button */}
                  <div className="pt-4">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      data-testid="checkout-submit-btn"
                      className="w-full py-4 px-6 rounded-xl bg-palette-coffee-brown hover:bg-palette-dark-espresso text-palette-soft-cream font-bold text-base shadow-warm-xs hover:shadow-warm-md transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-50"
                    >
                      {isSubmitting ? (
                        <>
                          <span className="inline-block w-4 h-4 border-2 border-palette-soft-cream border-t-transparent rounded-full animate-spin" />
                          <span>جاري تسجيل الطلب...</span>
                        </>
                      ) : (
                        <>
                          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                          <span>تأكيد وإرسال الطلب ({formatPrice(subtotal)})</span>
                        </>
                      )}
                    </button>
                    <p className="text-[11px] text-center text-palette-latte mt-2">
                      بالضغط على تأكيد، فإنك تؤكد رغبتك في استلام الطلب داخل مدينة السادات.
                    </p>
                  </div>
                </form>
              </div>
            </div>

            {/* Order Summary & Items List (5 cols) */}
            <div className="lg:col-span-5 space-y-5">
              <div className="bg-surface-raised rounded-2xl border border-border-default/80 p-6 shadow-warm-xs space-y-5 sticky top-20">
                <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
                  <h2 className="text-base font-bold text-palette-dark-espresso">
                    ملخص المنتجات في الطلب
                  </h2>
                  <Link
                    href="/cart"
                    className="text-xs text-palette-coffee-brown hover:underline font-semibold"
                  >
                    تعديل السلة
                  </Link>
                </div>

                {/* Items preview */}
                <div className="space-y-3 max-h-72 overflow-y-auto divide-y divide-border-subtle/60 pr-1">
                  {items.map((item) => (
                    <div
                      key={item.key}
                      data-testid={`checkout-item-${item.key}`}
                      className="pt-3 first:pt-0 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-palette-warm-beige/30 shrink-0 border border-border-subtle">
                          <Image
                            src={item.product.image}
                            alt={item.product.name_ar}
                            fill
                            sizes="48px"
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-palette-dark-espresso truncate">
                            {item.product.name_ar}
                          </p>
                          <div className="flex items-center gap-1.5 text-[11px] text-palette-latte">
                            <span>{getWeightLabel(item.weight)}</span>
                            <span>×</span>
                            <span className="font-semibold text-palette-dark-espresso">
                              {item.quantity}
                            </span>
                          </div>
                        </div>
                      </div>

                      <span className="text-xs font-bold text-palette-coffee-brown shrink-0">
                        {formatPrice(item.lineTotal)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Financial Summary */}
                <div className="pt-4 border-t border-border-subtle space-y-3 text-xs sm:text-sm">
                  <div className="flex items-center justify-between text-palette-roasted-brown">
                    <span>عدد الأصناف:</span>
                    <span className="font-semibold text-palette-dark-espresso">
                      {totalCount} منتج
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-palette-roasted-brown">
                    <span>المجموع الفرعي:</span>
                    <span
                      data-testid="checkout-subtotal"
                      className="font-bold text-palette-coffee-brown"
                    >
                      {formatPrice(subtotal)}
                    </span>
                  </div>

                  {/* Delivery Note */}
                  <div className="p-3 rounded-xl bg-palette-warm-beige/40 border border-palette-latte/20 space-y-1">
                    <div className="flex items-center gap-1.5 text-palette-dark-espresso font-semibold">
                      <svg className="w-4 h-4 text-palette-coffee-brown shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="16" x2="12" y2="12" />
                        <line x1="12" y1="8" x2="12.01" y2="8" />
                      </svg>
                      <span>رسوم التوصيل:</span>
                    </div>
                    <p className="text-[11px] text-palette-roasted-brown font-medium">
                      سيتم تأكيد رسوم التوصيل من المتجر
                    </p>
                    <p className="text-[10px] text-palette-latte">
                      يتم تحديد الرسوم وفقاً لموقع التسليم داخل مدينة السادات ويتم إبلاغك بها هاتفياً.
                    </p>
                  </div>

                  <div className="pt-3 border-t border-border-subtle flex items-center justify-between text-base">
                    <span className="font-bold text-palette-dark-espresso">
                      المجموع المبدئي للطلب:
                    </span>
                    <span className="font-bold text-lg text-palette-coffee-brown">
                      {formatPrice(subtotal)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Order Confirmation / Boundary Modal */}
      {isBoundaryModalOpen && submittedData && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="boundary-modal-title"
          data-testid="order-boundary-modal"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
        >
          <div className="bg-surface-raised rounded-2xl border border-border-default max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-6 text-right">
            {confirmedOrder ? (
              <>
                {/* Header with success check */}
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                    <svg className="w-6 h-6 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>
                  <div className="space-y-1">
                    <h3
                      id="boundary-modal-title"
                      className="text-lg sm:text-xl font-bold text-palette-dark-espresso"
                    >
                      تم إرسال وتسجيل طلبك بنجاح!
                    </h3>
                    <p className="text-xs text-palette-roasted-brown">
                      تم حفظ الطلب في النظام وإخطار إدارة فرع DR&apos;s Coffee في مدينة السادات.
                    </p>
                  </div>
                </div>

                {/* Real Order Number Card */}
                <div className="p-4 rounded-xl bg-palette-warm-beige/30 border border-palette-coffee-brown/30 text-center space-y-1">
                  <span className="text-[11px] font-bold text-palette-latte uppercase tracking-wider block">
                    رقم الطلب المعتمد
                  </span>
                  <div className="text-xl sm:text-2xl font-black text-palette-coffee-brown font-mono" dir="ltr">
                    {confirmedOrder.orderNumber}
                  </div>
                </div>

                {/* Order Summary Snapshot */}
                <div className="p-4 rounded-xl bg-surface-base border border-border-subtle space-y-2 text-xs text-palette-roasted-brown">
                  <div className="flex justify-between">
                    <span className="text-palette-latte">العميل:</span>
                    <span className="font-bold text-palette-dark-espresso">{submittedData.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-palette-latte">الهاتف:</span>
                    <span className="font-bold text-palette-dark-espresso" dir="ltr">{submittedData.phone}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-palette-latte">العنوان:</span>
                    <span className="font-semibold text-palette-dark-espresso">{submittedData.address}</span>
                  </div>
                  <div className="pt-2 border-t border-border-subtle flex justify-between">
                    <span className="text-palette-latte">مجموع البن:</span>
                    <span className="font-bold text-palette-coffee-brown">{formatPrice(confirmedOrder.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-palette-latte">مصاريف التوصيل:</span>
                    <span className="font-bold text-amber-700">تحدد هاتفياً من الفرع</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-palette-latte">طريقة الدفع:</span>
                    <span className="font-bold text-palette-dark-espresso">الدفع عند الاستلام (COD)</span>
                  </div>
                </div>

                {/* Store Phone Confirmation Notice */}
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs leading-relaxed space-y-1">
                  <p className="font-bold">الخطوة القادمة:</p>
                  <p>
                    سيتواصل معك فريق العمل هاتفياً لتأكيد الطلب وتحديد مصاريف التوصيل لعنوانك وموعد وصول المندوب.
                  </p>
                </div>

                {/* Actions */}
                <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
                  <Link
                    href={`/track?orderNumber=${encodeURIComponent(confirmedOrder.orderNumber)}&token=${encodeURIComponent(confirmedOrder.trackingToken)}`}
                    onClick={() => setIsBoundaryModalOpen(false)}
                    className="w-full sm:flex-1 py-3 px-4 rounded-xl bg-palette-coffee-brown hover:bg-palette-dark-espresso text-palette-soft-cream font-bold text-xs sm:text-sm text-center shadow-warm-xs transition-colors"
                  >
                    متابعة وتتبع الطلب ⭢
                  </Link>
                  <Link
                    href="/shop"
                    onClick={() => setIsBoundaryModalOpen(false)}
                    className="w-full sm:w-auto py-3 px-4 rounded-xl border border-border-default hover:bg-surface-base text-palette-roasted-brown text-xs sm:text-sm font-semibold transition-colors text-center"
                  >
                    العودة للمتجر
                  </Link>
                </div>
              </>
            ) : (
              <>
                {/* Fallback Boundary Header */}
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                    <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M9 11l3 3L22 4" />
                      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                    </svg>
                  </div>
                  <div className="space-y-1">
                    <h3
                      id="boundary-modal-title"
                      className="text-lg sm:text-xl font-bold text-palette-dark-espresso"
                    >
                      تم التحقق من النموذج — إرسال الطلب غير متاح حالياً
                    </h3>
                    <p className="text-xs text-palette-roasted-brown">
                      تم التحقق من صحة مدخلات النموذج والسلة بنجاح، ولكن لم يتم تسجيل أو إرسال أي طلب فعلي.
                    </p>
                  </div>
                </div>

                {/* Verified Form & Order Recap */}
                <div className="p-4 rounded-xl bg-surface-base border border-border-subtle space-y-2.5 text-xs text-palette-roasted-brown">
                  <div className="font-semibold text-palette-dark-espresso pb-1 border-b border-border-subtle/60">
                    بيانات النموذج التي تم التحقق من صحتها:
                  </div>
                  <div className="flex justify-between">
                    <span className="text-palette-latte">اسم العميل:</span>
                    <span className="font-bold text-palette-dark-espresso">{submittedData.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-palette-latte">رقم الهاتف:</span>
                    <span className="font-bold text-palette-dark-espresso" dir="ltr">{submittedData.phone}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-palette-latte">عنوان التوصيل:</span>
                    <span className="font-semibold text-palette-dark-espresso">{submittedData.address}</span>
                  </div>
                  {submittedData.notes && (
                    <div className="flex justify-between">
                      <span className="text-palette-latte">ملاحظات:</span>
                      <span className="text-palette-dark-espresso">{submittedData.notes}</span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-border-subtle flex justify-between">
                    <span className="text-palette-latte">المجموع الفرعي:</span>
                    <span className="font-bold text-palette-coffee-brown">{formatPrice(submittedData.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-palette-latte">طريقة الدفع:</span>
                    <span className="font-bold text-palette-dark-espresso">الدفع عند الاستلام (COD)</span>
                  </div>
                </div>

                {/* Scope Boundary Notice */}
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 space-y-1.5 text-xs leading-relaxed">
                  <div className="font-bold flex items-center gap-1.5 text-amber-950">
                    <svg className="w-4 h-4 text-amber-700 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="16" x2="12" y2="12" />
                      <line x1="12" y1="8" x2="12.01" y2="8" />
                    </svg>
                    <span>تنبيه بخصوص تكامل النظام (Backend Integration):</span>
                  </div>
                  <p>
                    تم التحقق من صحة مدخلات النموذج وسلة المشتريات بنجاح في الواجهة الأمامية فقط.
                  </p>
                  <p className="font-medium">
                    إرسال الطلبات الفعلي غير متاح حالياً نظراً لأن مرحلة الربط مع النظام الخلفي (Backend Integration) لم تُنفّذ بعد. لم يتم إنشاء أي رقم طلب أو تسجيل طلب في قاعدة البيانات.
                  </p>
                </div>

                {/* Modal Actions */}
                <div className="flex items-center gap-3 pt-2">
                  <Link
                    href="/shop"
                    onClick={() => {
                      setIsBoundaryModalOpen(false);
                      clearCart();
                    }}
                    data-testid="modal-return-shop-btn"
                    className="flex-1 py-3 px-4 rounded-xl bg-palette-coffee-brown hover:bg-palette-dark-espresso text-palette-soft-cream font-bold text-xs sm:text-sm text-center shadow-warm-xs transition-colors"
                  >
                    العودة للمتجر
                  </Link>
                  <button
                    type="button"
                    onClick={() => setIsBoundaryModalOpen(false)}
                    data-testid="modal-close-btn"
                    className="py-3 px-4 rounded-xl border border-border-default hover:bg-surface-base text-palette-roasted-brown text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                  >
                    إغلاق
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
