"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useCart } from "@/lib/context/CartContext";
import { useCustomer } from "@/components/growth/CustomerProvider";
import {
  formatPrice,
  formatTotalWeight,
  getGrindOption,
} from "@/lib/data/products";
import { normalizeCouponCode, normalizeEgyptianPhone } from "@/lib/validation/customer";
import { isDrinkProductType } from "@/types/commerce";
import {
  WhatsAppOrderService,
  WhatsAppOrderPayload,
} from "@/lib/services/whatsapp-order";

interface FormErrors {
  name?: string;
  phone?: string;
  area?: string;
  address?: string;
}

interface PendingOrderSnapshot {
  orderNumber?: string;
  trackingToken?: string;
  backendSaved: boolean;
  whatsappUrl: string;
  whatsappMessage: string;
  subtotal: number;
  totalWeightGrams: number;
  totalCount: number;
  customerName: string;
  customerPhone: string;
  area: string;
  fullAddress: string;
}

function validateEgyptianPhone(input: string): boolean {
  const normalized = normalizeEgyptianPhone(input);
  return /^01[0125][0-9]{8}$/.test(normalized);
}

export default function CheckoutPage() {
  const {
    items,
    totalCount,
    totalWeightGrams,
    originalSubtotal,
    discountTotal,
    subtotal,
    isHydrated,
    clearCart,
  } = useCart();
  const {
    recognized,
    coupon: recognizedCoupon,
    storedCouponCode,
    appliedCoupon,
    setAppliedCoupon,
    openRegisterModal,
  } = useCustomer();

  // Optional Coupon State (NEVER auto-applied; always revalidated against /api/coupons/validate)
  const [couponInput, setCouponInput] = useState(appliedCoupon?.code || storedCouponCode || "");
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponFeedback, setCouponFeedback] = useState<{
    applied: boolean;
    code?: string;
    couponDiscountAmount: number;
    message: string;
    tone: "success" | "info" | "error";
  } | null>(null);
  const lastCheckoutValidatedRef = React.useRef<string>("");

  // Required Fields
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [area, setArea] = useState("");
  const [address, setAddress] = useState("");

  // Optional Fields
  const [buildingAndApartment, setBuildingAndApartment] = useState("");
  const [deliveryInstructions, setDeliveryInstructions] = useState("");
  const [orderNotes, setOrderNotes] = useState("");

  // State
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionNotice, setSubmissionNotice] = useState<string | null>(null);
  const [pendingOrder, setPendingOrder] = useState<PendingOrderSnapshot | null>(
    null
  );
  const [copiedMessage, setCopiedMessage] = useState(false);

  const validateForm = (): FormErrors => {
    const newErrors: FormErrors = {};

    if (!name.trim()) {
      newErrors.name = "يرجى كتابة الاسم بالكامل.";
    } else if (name.trim().length < 3) {
      newErrors.name = "الاسم يجب أن يحتوي على 3 أحرف على الأقل.";
    }

    if (!phone.trim()) {
      newErrors.phone = "يرجى إدخال رقم الموبايل المصري.";
    } else if (!validateEgyptianPhone(phone.trim())) {
      newErrors.phone =
        "يرجى إدخال رقم موبايل مصري صحيح (11 رقماً يبدأ بـ 010 أو 011 أو 012 أو 015).";
    }

    if (!area.trim()) {
      newErrors.area = "يرجى إدخال المدينة أو المنطقة (مثال: المنطقة السكنية الرابعة — مدينة السادات).";
    } else if (area.trim().length < 2) {
      newErrors.area = "يرجى كتابة اسم المنطقة بشكل واضح.";
    }

    if (!address.trim()) {
      newErrors.address = "يرجى إدخال العنوان بالتفصيل.";
    } else if (address.trim().length < 5) {
      newErrors.address = "يرجى كتابة عنوان أوضح (الشارع أو المعلم المميز).";
    }

    return newErrors;
  };

  const handleApplyCoupon = async (overrideCode?: string) => {
    const code = normalizeCouponCode(
      overrideCode ?? (couponInput || recognizedCoupon?.code || "")
    );
    if (!code) {
      setCouponFeedback({
        applied: false,
        couponDiscountAmount: 0,
        message: "يرجى إدخال كود الكوبون أولاً.",
        tone: "error",
      });
      return;
    }

    setCouponLoading(true);
    setCouponFeedback(null);

    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          phone: phone.trim() ? normalizeEgyptianPhone(phone.trim()) : undefined,
          items: items.map((it) => ({
            productId: it.productId,
            variantId: it.variantId,
            variantKey: it.variantKey,
            quantity: it.quantity,
          })),
        }),
      });
      const data = await res.json();

      if (data?.valid && data?.applied) {
        const finalCode = data.code || code;
        const discAmt = Number(data.couponDiscountAmount || 0);
        const msg = data.message || "تم تطبيق الكوبون بنجاح.";
        setCouponInput(finalCode);
        setAppliedCoupon({ code: finalCode, couponDiscountAmount: discAmt, message: msg });
        setCouponFeedback({
          applied: true,
          code: finalCode,
          couponDiscountAmount: discAmt,
          message: msg,
          tone: "success",
        });
      } else if (data?.valid && !data?.applied && data?.reason === "automatic_discount_better") {
        setAppliedCoupon(null);
        setCouponFeedback({
          applied: false,
          code: data.code || code,
          couponDiscountAmount: 0,
          message: data.message,
          tone: "info",
        });
      } else {
        setAppliedCoupon(null);
        setCouponFeedback({
          applied: false,
          couponDiscountAmount: 0,
          message: data?.message || "الكوبون غير صالح للاستخدام حالياً.",
          tone: "error",
        });
      }
    } catch {
      setCouponFeedback({
        applied: false,
        couponDiscountAmount: 0,
        message: "تعذّر التحقق من الكوبون حالياً. حاول مرة أخرى.",
        tone: "error",
      });
    } finally {
      setCouponLoading(false);
    }
  };

  const activeCouponDiscount =
    couponFeedback?.applied && couponFeedback.couponDiscountAmount > 0
      ? couponFeedback.couponDiscountAmount
      : 0;

  // Always revalidate any stored/carried coupon against /api/coupons/validate on checkout load
  const checkoutItemsSig = items.map((i) => `${i.key}:${i.quantity}:${i.lineTotal}`).join("|");
  const carriedCouponCode = appliedCoupon?.code || storedCouponCode;
  React.useEffect(() => {
    if (!isHydrated || items.length === 0 || !carriedCouponCode) return;
    const key = `${carriedCouponCode}::${checkoutItemsSig}`;
    if (lastCheckoutValidatedRef.current === key) return;
    lastCheckoutValidatedRef.current = key;
    setCouponInput(carriedCouponCode);
    void handleApplyCoupon(carriedCouponCode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHydrated, items.length, carriedCouponCode, checkoutItemsSig]);
  const effectiveDiscountTotal =
    activeCouponDiscount > 0 ? activeCouponDiscount : discountTotal;
  const effectiveSubtotal =
    activeCouponDiscount > 0
      ? Math.max(0, Math.round((originalSubtotal - activeCouponDiscount) * 100) / 100)
      : subtotal;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;

    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setSubmissionNotice(null);
    setIsSubmitting(true);

    const normalizedPhone = normalizeEgyptianPhone(phone.trim());
    const combinedAddress = [
      area.trim(),
      address.trim(),
      buildingAndApartment.trim() ? `(${buildingAndApartment.trim()})` : "",
    ]
      .filter(Boolean)
      .join(" — ");

    const combinedNotes = [
      deliveryInstructions.trim()
        ? `تعليمات التوصيل: ${deliveryInstructions.trim()}`
        : "",
      orderNotes.trim() ? `ملاحظات: ${orderNotes.trim()}` : "",
    ]
      .filter(Boolean)
      .join(" | ");

    let backendOrderNumber: string | undefined;
    let backendTrackingToken: string | undefined;
    let backendSaved = false;
    let serverCouponApplied = activeCouponDiscount > 0;
    let serverCouponCode = activeCouponDiscount > 0 ? couponFeedback?.code ?? null : null;
    let serverCouponDiscount = activeCouponDiscount;

    // Attempt backend order registration (non-blocking if DB is unavailable)
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: name.trim(),
          customerPhone: normalizedPhone,
          deliveryAddress: combinedAddress,
          deliveryNotes: combinedNotes || null,
          couponCode:
            couponFeedback?.applied && couponFeedback.code
              ? couponFeedback.code
              : undefined,
          items: items.map((it) => ({
            productId: it.productId,
            variantId: it.variantId,
            variantKey: it.variantKey,
            grindPreference: it.grind,
            temperature: it.temperature,
            addonIds: it.addons.map((a) => a.id),
            quantity: it.quantity,
          })),
        }),
      });

      const result = await res.json();
      if (res.status === 409 && result?.error === "COUPON_REJECTED") {
        // Do NOT silently place a full-price order when the customer's applied coupon became invalid
        setCouponFeedback({
          applied: false,
          couponDiscountAmount: 0,
          message:
            result.message ||
            "لم يعد الكوبون صالحاً للتطبيق. تم إزالة الخصم لمراجعة الإجمالي قبل المتابعة.",
          tone: "error",
        });
        setSubmissionNotice(
          "تم إيقاف إرسال الطلب لأن الكوبون المطبّق لم يعد صالحاً. راجع الإجمالي المحدّث ثم اضغط زر تجهيز الطلب للمتابعة بدون كوبون."
        );
        setIsSubmitting(false);
        return;
      }

      if (res.ok && result.success && result.order) {
        backendOrderNumber = result.order.orderNumber;
        backendTrackingToken = result.order.trackingToken;
        backendSaved = true;
        if (typeof result.order.couponApplied === "boolean") {
          serverCouponApplied = result.order.couponApplied;
          serverCouponCode = result.order.couponCode ?? null;
          serverCouponDiscount = Number(result.order.couponDiscountTotal ?? 0);
        }
      }
    } catch {
      // Backend unavailable; WhatsApp ordering remains fully functional
      backendSaved = false;
    }

    const whatsappPayload: WhatsAppOrderPayload = {
      customer: {
        fullName: name.trim(),
        phone: normalizedPhone,
        area: area.trim(),
        address: address.trim(),
        buildingAndApartment: buildingAndApartment.trim() || undefined,
        deliveryInstructions: deliveryInstructions.trim() || undefined,
        orderNotes: orderNotes.trim() || undefined,
      },
      items: items.map((it) => ({
        productNameAr: it.productNameAr,
        productType: it.productType,
        variantLabelAr: it.variantLabelAr,
        weightGrams: it.weightGrams,
        grind: it.grind,
        temperature: it.temperature,
        addons: it.addons,
        quantity: it.quantity,
        originalUnitPrice: it.originalUnitPrice,
        discountAmountPerUnit: it.discountAmountPerUnit,
        discountLabel: it.discountLabel,
        unitPrice: it.unitPrice,
        lineTotal: it.lineTotal,
      })),
      originalSubtotal,
      discountTotal: serverCouponApplied ? serverCouponDiscount : discountTotal,
      subtotal: serverCouponApplied
        ? Math.max(0, Math.round((originalSubtotal - serverCouponDiscount) * 100) / 100)
        : subtotal,
      deliveryFee: null,
      orderNumber: backendOrderNumber ?? null,
      couponCode: serverCouponApplied ? serverCouponCode : null,
      couponDiscountTotal: serverCouponApplied ? serverCouponDiscount : 0,
    };

    const whatsappMessage = WhatsAppOrderService.buildOrderMessage(whatsappPayload);
    const whatsappUrl = WhatsAppOrderService.buildWhatsAppUrl(whatsappPayload);

    // Important: preserve cart after opening WhatsApp; do NOT auto-clear or mark confirmed
    setPendingOrder({
      orderNumber: backendOrderNumber,
      trackingToken: backendTrackingToken,
      backendSaved,
      whatsappUrl,
      whatsappMessage,
      subtotal,
      totalWeightGrams,
      totalCount,
      customerName: name.trim(),
      customerPhone: normalizedPhone,
      area: area.trim(),
      fullAddress: combinedAddress,
    });

    setIsSubmitting(false);
  };

  const handleCopyMessage = async () => {
    if (!pendingOrder) return;
    try {
      await navigator.clipboard.writeText(pendingOrder.whatsappMessage);
      setCopiedMessage(true);
      setTimeout(() => setCopiedMessage(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div className="min-h-screen bg-bg-primary pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 pt-8">
        {/* Breadcrumb Navigation */}
        <nav aria-label="مسار التنقل" className="mb-6 text-xs sm:text-sm text-palette-roasted-brown">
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
            أدخل بيانات التوصيل لتجهيز ملخص طلبك الكامل وإرساله مباشرة عبر واتساب للتأكيد من الفرع.
          </p>
        </div>

        {/* Empty Cart Guard */}
        {!isHydrated || items.length === 0 ? (
          <div className="bg-surface-raised rounded-2xl border border-border-default p-8 sm:p-14 text-center max-w-lg mx-auto shadow-warm-xs my-8 space-y-5">
            <div className="w-16 h-16 rounded-full bg-palette-warm-cream text-palette-coffee-brown flex items-center justify-center mx-auto">
              <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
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
                أضف أصناف القهوة المفضلة لديك أولاً (بدءاً من 125 جرام) قبل الانتقال لإتمام الطلب.
              </p>
            </div>
            <Link
              href="/shop"
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-palette-coffee-brown text-palette-soft-cream font-bold text-xs sm:text-sm hover:bg-palette-warm-caramel shadow-warm-xs transition-colors"
            >
              الذهاب إلى المتجر
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Customer Details Form (7 cols) */}
            <div className="lg:col-span-7">
              <div className="bg-surface-raised rounded-2xl border border-border-default p-5 sm:p-8 shadow-warm-xs">
                <h2 className="text-lg font-bold text-palette-dark-espresso pb-4 mb-6 border-b border-border-subtle flex items-center gap-2">
                  <svg className="w-5 h-5 text-palette-coffee-brown" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  <span>بيانات العميل والتوصيل</span>
                </h2>

                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  {submissionNotice && (
                    <div
                      role="alert"
                      data-testid="checkout-submission-notice"
                      className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs sm:text-sm font-semibold leading-relaxed"
                    >
                      {submissionNotice}
                    </div>
                  )}
                  {/* Full Name & Phone Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="customer-name"
                        className="block text-xs sm:text-sm font-bold text-palette-dark-espresso mb-1.5"
                      >
                        الاسم بالكامل <span className="text-red-600" aria-hidden="true">*</span>
                      </label>
                      <input
                        id="customer-name"
                        name="name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                        }}
                        placeholder="مثال: محمد أحمد"
                        data-testid="input-customer-name"
                        className={`w-full px-4 py-3 rounded-xl border bg-surface-base text-palette-dark-espresso text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 ${
                          errors.name
                            ? "border-red-500 focus-visible:ring-red-400 bg-red-50/20"
                            : "border-border-default focus-visible:ring-palette-coffee-brown"
                        }`}
                      />
                      {errors.name && (
                        <p data-testid="error-customer-name" className="text-xs text-red-600 mt-1.5">
                          {errors.name}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="customer-phone"
                        className="block text-xs sm:text-sm font-bold text-palette-dark-espresso mb-1.5"
                      >
                        رقم الموبايل (مصر) <span className="text-red-600" aria-hidden="true">*</span>
                      </label>
                      <input
                        id="customer-phone"
                        name="phone"
                        type="tel"
                        dir="ltr"
                        required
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
                      {errors.phone && (
                        <p data-testid="error-customer-phone" className="text-xs text-red-600 mt-1.5">
                          {errors.phone}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* City / Area & Building/Apartment */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="delivery-area"
                        className="block text-xs sm:text-sm font-bold text-palette-dark-espresso mb-1.5"
                      >
                        المدينة / المنطقة <span className="text-red-600" aria-hidden="true">*</span>
                      </label>
                      <input
                        id="delivery-area"
                        name="area"
                        type="text"
                        required
                        value={area}
                        onChange={(e) => {
                          setArea(e.target.value);
                          if (errors.area) setErrors((prev) => ({ ...prev, area: undefined }));
                        }}
                        placeholder="مثال: مدينة السادات — المنطقة الرابعة"
                        data-testid="input-delivery-area"
                        className={`w-full px-4 py-3 rounded-xl border bg-surface-base text-palette-dark-espresso text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 ${
                          errors.area
                            ? "border-red-500 focus-visible:ring-red-400 bg-red-50/20"
                            : "border-border-default focus-visible:ring-palette-coffee-brown"
                        }`}
                      />
                      {errors.area && (
                        <p data-testid="error-delivery-area" className="text-xs text-red-600 mt-1.5">
                          {errors.area}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="building-apartment"
                        className="block text-xs sm:text-sm font-bold text-palette-dark-espresso mb-1.5"
                      >
                        العمارة / الشقة <span className="text-palette-roasted-brown font-normal text-xs">(اختياري)</span>
                      </label>
                      <input
                        id="building-apartment"
                        name="buildingAndApartment"
                        type="text"
                        value={buildingAndApartment}
                        onChange={(e) => setBuildingAndApartment(e.target.value)}
                        placeholder="مثال: عمارة 12 — الدور الثالث — شقة 6"
                        data-testid="input-building-apartment"
                        className="w-full px-4 py-3 rounded-xl border border-border-default bg-surface-base text-palette-dark-espresso text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palette-coffee-brown transition-colors"
                      />
                    </div>
                  </div>

                  {/* Detailed Address */}
                  <div>
                    <label
                      htmlFor="delivery-address"
                      className="block text-xs sm:text-sm font-bold text-palette-dark-espresso mb-1.5"
                    >
                      العنوان بالتفصيل <span className="text-red-600" aria-hidden="true">*</span>
                    </label>
                    <textarea
                      id="delivery-address"
                      name="address"
                      rows={2}
                      required
                      value={address}
                      onChange={(e) => {
                        setAddress(e.target.value);
                        if (errors.address) setErrors((prev) => ({ ...prev, address: undefined }));
                      }}
                      placeholder="اسم الشارع، رقم القطعة أو أقرب معلم مميز..."
                      data-testid="input-delivery-address"
                      className={`w-full px-4 py-3 rounded-xl border bg-surface-base text-palette-dark-espresso text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 ${
                        errors.address
                          ? "border-red-500 focus-visible:ring-red-400 bg-red-50/20"
                          : "border-border-default focus-visible:ring-palette-coffee-brown"
                      }`}
                    />
                    {errors.address && (
                      <p data-testid="error-delivery-address" className="text-xs text-red-600 mt-1.5">
                        {errors.address}
                      </p>
                    )}
                  </div>

                  {/* Optional Delivery Instructions & Order Notes */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="delivery-instructions"
                        className="block text-xs sm:text-sm font-bold text-palette-dark-espresso mb-1.5"
                      >
                        تعليمات التوصيل <span className="text-palette-roasted-brown font-normal text-xs">(اختياري)</span>
                      </label>
                      <input
                        id="delivery-instructions"
                        name="deliveryInstructions"
                        type="text"
                        value={deliveryInstructions}
                        onChange={(e) => setDeliveryInstructions(e.target.value)}
                        placeholder="مثال: الاتصال قبل الوصول بـ 10 دقائق"
                        data-testid="input-delivery-instructions"
                        className="w-full px-4 py-3 rounded-xl border border-border-default bg-surface-base text-palette-dark-espresso text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palette-coffee-brown transition-colors"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="order-notes"
                        className="block text-xs sm:text-sm font-bold text-palette-dark-espresso mb-1.5"
                      >
                        ملاحظات على الطلب <span className="text-palette-roasted-brown font-normal text-xs">(اختياري)</span>
                      </label>
                      <input
                        id="order-notes"
                        name="orderNotes"
                        type="text"
                        value={orderNotes}
                        onChange={(e) => setOrderNotes(e.target.value)}
                        placeholder="أي طلبات خاصة بالتغليف أو التحضير..."
                        data-testid="input-order-notes"
                        className="w-full px-4 py-3 rounded-xl border border-border-default bg-surface-base text-palette-dark-espresso text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palette-coffee-brown transition-colors"
                      />
                    </div>
                  </div>

                  {/* Payment Method Notice Box */}
                  <div className="pt-1">
                    <span className="block text-xs sm:text-sm font-bold text-palette-dark-espresso mb-2">
                      طريقة الدفع:
                    </span>
                    <div className="p-4 rounded-xl border border-palette-coffee-brown/35 bg-palette-warm-cream/40 flex items-start gap-3">
                      <div className="w-4 h-4 rounded-full border-4 border-palette-coffee-brown bg-surface-base mt-1 shrink-0" />
                      <div>
                        <span className="font-bold text-sm text-palette-dark-espresso block">
                          الدفع عند الاستلام (Cash on Delivery)
                        </span>
                        <p className="text-xs text-palette-roasted-brown mt-0.5 leading-relaxed">
                          يتم تأكيد رسوم التوصيل حسب منطقتك عبر الفرع أو واتساب، والسداد نقداً عند الاستلام.
                        </p>
                      </div>
                    </div>
                  </div>

                  {submissionNotice && (
                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                      {submissionNotice}
                    </div>
                  )}

                  {/* Submit Button */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      data-testid="checkout-submit-btn"
                      className="w-full py-4 px-6 rounded-xl bg-palette-coffee-brown hover:bg-palette-warm-caramel text-palette-soft-cream font-bold text-base shadow-warm-xs hover:shadow-warm-md transition-all duration-200 cursor-pointer flex items-center justify-center gap-2.5 active:scale-[0.99] disabled:opacity-50"
                    >
                      {isSubmitting ? (
                        <>
                          <span className="inline-block w-4 h-4 border-2 border-palette-soft-cream border-t-transparent rounded-full animate-spin" />
                          <span>جاري تجهيز ملخص الطلب...</span>
                        </>
                      ) : (
                        <>
                          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                          <span>تجهيز الطلب للتأكيد عبر واتساب ({formatPrice(effectiveSubtotal)})</span>
                        </>
                      )}
                    </button>
                    <p className="text-[11px] text-center text-palette-roasted-brown mt-2">
                      لن يتم مسح سلة المشتريات تلقائياً عند فتح واتساب، ويمكنك مراجعة الملخص قبل الإرسال.
                    </p>
                  </div>
                </form>
              </div>
            </div>

            {/* Order Review & Summary (5 cols) */}
            <div className="lg:col-span-5">
              <div className="bg-surface-raised rounded-2xl border border-border-default p-5 sm:p-6 shadow-warm-xs space-y-5 sticky top-20">
                <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
                  <h2 className="text-base font-bold text-palette-dark-espresso">
                    مراجعة المنتجات ({totalCount} عبوة)
                  </h2>
                  <Link
                    href="/cart"
                    className="text-xs text-palette-coffee-brown hover:underline font-semibold"
                  >
                    تعديل السلة
                  </Link>
                </div>

                <div className="space-y-3 max-h-80 overflow-y-auto divide-y divide-border-subtle/70">
                  {items.map((item) => (
                    <div
                      key={item.key}
                      data-testid={`checkout-item-${item.key}`}
                      className="pt-3 first:pt-0 flex items-start justify-between gap-3"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-palette-warm-cream/40 shrink-0 border border-border-subtle">
                          <Image
                            src={item.productImage}
                            alt={item.productNameAr}
                            fill
                            sizes="48px"
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-xs font-bold text-palette-dark-espresso truncate">
                            {item.productNameAr}
                          </p>
                          <p className="text-[11px] text-palette-roasted-brown">
                            <span className="font-semibold">{item.variantLabelAr}</span>
                            {!isDrinkProductType(item.productType) && item.grind && (
                              <>
                                {" • "}
                                <span>{getGrindOption(item.grind).shortLabelAr}</span>
                              </>
                            )}
                            {isDrinkProductType(item.productType) && item.temperature && (
                              <>
                                {" • "}
                                <span>{item.temperature === "hot" ? "ساخن" : "مثلج"}</span>
                              </>
                            )}
                          </p>
                          {item.addons.length > 0 && (
                            <p className="text-[10px] text-palette-roasted-brown/80">
                              إضافات: {item.addons.map((a) => a.name_ar).join("، ")}
                            </p>
                          )}
                          <p className="text-[11px] text-palette-roasted-brown/80">
                            {item.quantity} × {formatPrice(item.unitPrice)}
                            {item.discountAmountPerUnit > 0 && (
                              <span className="mr-1.5 text-emerald-700 font-semibold">
                                (خصم {formatPrice(item.discountAmountPerUnit)})
                              </span>
                            )}
                          </p>
                        </div>
                      </div>

                      <span className="text-xs font-bold text-palette-coffee-brown shrink-0">
                        {formatPrice(item.lineTotal)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Optional Coupon Section (Explicit apply, never stacked) */}
                <div className="pt-4 border-t border-border-subtle space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="checkout-coupon-input"
                      className="text-xs font-bold text-palette-dark-espresso"
                    >
                      كود الخصم / الكوبون الترحيبي
                    </label>
                    {!recognized && (
                      <button
                        type="button"
                        onClick={() => openRegisterModal("checkout")}
                        className="text-[11px] font-bold text-[#765333] hover:underline cursor-pointer"
                      >
                        احصل على 15% خصم
                      </button>
                    )}
                  </div>

                  {recognizedCoupon?.status === "issued" && !couponInput && !couponFeedback?.applied && (
                    <button
                      type="button"
                      onClick={() => setCouponInput(recognizedCoupon.code)}
                      className="w-full text-right px-3 py-2 rounded-xl bg-[#F5E8DA]/70 border border-dashed border-[#B99A79] text-xs text-[#2D1D13] hover:bg-[#F5E8DA] transition-colors cursor-pointer"
                    >
                      لديك كوبون ترحيبي متاح:{" "}
                      <span className="font-mono font-bold" dir="ltr">
                        {recognizedCoupon.code}
                      </span>{" "}
                      — اضغط لتعبئته
                    </button>
                  )}

                  <div className="flex gap-2">
                    <input
                      id="checkout-coupon-input"
                      type="text"
                      value={couponInput}
                      onChange={(e) => {
                        setCouponInput(e.target.value.toUpperCase());
                        if (couponFeedback) setCouponFeedback(null);
                      }}
                      placeholder="DRS-XXXX-XXXX"
                      dir="ltr"
                      className="flex-1 px-3 py-2.5 rounded-xl border border-border-default bg-surface-base text-xs font-mono text-palette-dark-espresso focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#765333]"
                    />
                    <button
                      type="button"
                      onClick={() => void handleApplyCoupon()}
                      disabled={couponLoading}
                      data-testid="apply-coupon-btn"
                      className="px-4 py-2.5 rounded-xl bg-[#2D1D13] hover:bg-[#765333] disabled:opacity-60 text-[#FAF6F0] text-xs font-bold transition-colors shrink-0 cursor-pointer"
                    >
                      {couponLoading ? "جاري التحقق..." : "تطبيق"}
                    </button>
                  </div>

                  {couponFeedback && (
                    <p
                      data-testid="coupon-feedback"
                      className={`text-xs rounded-xl px-3 py-2 border leading-relaxed ${
                        couponFeedback.tone === "success"
                          ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                          : couponFeedback.tone === "info"
                          ? "bg-amber-50 border-amber-200 text-amber-900"
                          : "bg-red-50 border-red-200 text-red-700"
                      }`}
                    >
                      {couponFeedback.message}
                    </p>
                  )}
                </div>

                {/* Totals */}
                <div className="pt-4 border-t border-border-subtle space-y-2.5 text-xs sm:text-sm">
                  {totalWeightGrams > 0 && (
                    <div className="flex items-center justify-between text-palette-roasted-brown">
                      <span>إجمالي وزن القهوة:</span>
                      <span className="font-semibold text-palette-dark-espresso">
                        {formatTotalWeight(totalWeightGrams)}
                      </span>
                    </div>
                  )}

                  {effectiveDiscountTotal > 0 && (
                    <>
                      <div className="flex items-center justify-between text-palette-roasted-brown">
                        <span>المجموع قبل الخصم:</span>
                        <span className="line-through">{formatPrice(originalSubtotal)}</span>
                      </div>
                      <div className="flex items-center justify-between text-emerald-700 font-bold">
                        <span>
                          {activeCouponDiscount > 0
                            ? `خصم الكوبون (${couponFeedback?.code}):`
                            : "إجمالي التوفير:"}
                        </span>
                        <span>-{formatPrice(effectiveDiscountTotal)}</span>
                      </div>
                    </>
                  )}

                  <div className="flex items-center justify-between text-palette-roasted-brown">
                    <span>إجمالي المنتجات:</span>
                    <span
                      data-testid="checkout-subtotal"
                      className="font-bold text-palette-coffee-brown"
                    >
                      {formatPrice(effectiveSubtotal)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-palette-roasted-brown">
                    <span>رسوم التوصيل:</span>
                    <span className="font-semibold text-palette-coffee-brown">
                      تُحدَّد من الفرع حسب المنطقة
                    </span>
                  </div>

                  <div className="pt-3 border-t border-border-subtle flex items-center justify-between text-base">
                    <span className="font-bold text-palette-dark-espresso">
                      الإجمالي قبل التوصيل:
                    </span>
                    <span className="font-black text-lg text-palette-coffee-brown">
                      {formatPrice(effectiveSubtotal)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* WhatsApp Order Handoff & Pending Confirmation Modal */}
      {pendingOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="whatsapp-order-modal-title"
          data-testid="whatsapp-order-modal"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
        >
          <div className="bg-surface-raised rounded-2xl border border-border-default max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 shadow-2xl space-y-5 text-right">
            {/* Header — Pending Confirmation Status (never falsely marked confirmed) */}
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                  بانتظار التأكيد عبر واتساب
                </span>
                <h3
                  id="whatsapp-order-modal-title"
                  className="text-lg sm:text-xl font-bold text-palette-dark-espresso"
                >
                  ملخص طلبك جاهز للإرسال
                </h3>
                <p className="text-xs text-palette-roasted-brown">
                  {pendingOrder.backendSaved && pendingOrder.orderNumber
                    ? `تم حفظ الطلب مبدئياً برقم ${pendingOrder.orderNumber}. أرسل الرسالة على واتساب لتأكيد التوصيل مع الفرع.`
                    : "اضغط على زر واتساب أدناه لإرسال تفاصيل طلبك الكاملة مباشرة لفرع DR's Coffee وتأكيده."}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setPendingOrder(null)}
                aria-label="إغلاق النافذة"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-palette-roasted-brown hover:bg-palette-warm-cream cursor-pointer shrink-0"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {/* Optional Backend Order Number */}
            {pendingOrder.backendSaved && pendingOrder.orderNumber && (
              <div className="p-3.5 rounded-xl bg-palette-warm-cream/60 border border-palette-coffee-brown/30 text-center space-y-1">
                <span className="text-[11px] font-bold text-palette-roasted-brown block">
                  رقم الطلب المبدئي (قيد المراجعة)
                </span>
                <div className="text-xl font-black text-palette-coffee-brown font-mono" dir="ltr">
                  {pendingOrder.orderNumber}
                </div>
              </div>
            )}

            {/* Formatted Message Preview */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-palette-dark-espresso">
                  معاينة رسالة واتساب:
                </span>
                <button
                  type="button"
                  onClick={handleCopyMessage}
                  className="text-xs font-semibold text-palette-coffee-brown hover:underline cursor-pointer"
                >
                  {copiedMessage ? "تم النسخ ✓" : "نسخ نص الطلب"}
                </button>
              </div>
              <pre
                data-testid="whatsapp-message-preview"
                className="p-3.5 rounded-xl bg-surface-base border border-border-subtle text-xs text-palette-dark-espresso whitespace-pre-wrap font-arabic leading-relaxed max-h-56 overflow-y-auto"
              >
                {pendingOrder.whatsappMessage}
              </pre>
            </div>

            {/* Primary WhatsApp Action */}
            <div className="space-y-2.5 pt-1">
              <a
                href={pendingOrder.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="open-whatsapp-order-btn"
                className="w-full py-3.5 px-5 rounded-xl bg-[#25D366] hover:brightness-95 text-white font-bold text-sm sm:text-base shadow-md transition-all flex items-center justify-center gap-2.5"
              >
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.359 5l-1.422 5.188 5.313-1.391c1.469.797 3.125 1.219 4.719 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.828 14.125c-.25.703-1.422 1.344-1.969 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1-.328-1.719-.641-3.031-1.313-5-4.375-5.156-4.578-.156-.203-1.234-1.641-1.234-3.125 0-1.484.781-2.219 1.063-2.516.281-.297.609-.375.813-.375.203 0 .406.016.594.016.188 0 .438-.078.688.531.25.609.859 2.094.938 2.25.078.156.125.344.031.547-.094.203-.156.328-.313.5-.156.172-.328.391-.469.516-.156.141-.328.297-.141.625.188.328.844 1.391 1.813 2.25 1.25 1.109 2.297 1.453 2.625 1.609.328.156.516.125.719-.094.203-.219.859-1 1.094-1.344.234-.344.469-.297.781-.172.313.125 2 .938 2.344 1.109.344.172.578.266.656.406.078.141.078.828-.172 1.531z" />
                </svg>
                <span>إرسال الطلب عبر واتساب الآن</span>
              </a>

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPendingOrder(null)}
                  className="flex-1 py-2.5 px-3 rounded-xl border border-border-default hover:bg-surface-base text-palette-dark-espresso text-xs font-semibold transition-colors cursor-pointer"
                >
                  تعديل البيانات أو السلة
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearCart();
                    setPendingOrder(null);
                  }}
                  className="py-2.5 px-3 rounded-xl border border-transparent hover:border-red-200 text-red-700 text-xs font-semibold transition-colors cursor-pointer"
                >
                  تفريغ السلة بعد الإرسال
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
