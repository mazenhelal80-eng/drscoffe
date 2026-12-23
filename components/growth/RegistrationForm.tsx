"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  type CustomerRegistrationErrors,
  normalizeDigits,
  validateCustomerRegistrationInput,
} from "@/lib/validation/customer";
import type { PublicCouponInfo } from "@/types/commerce";
import { useCustomer } from "./CustomerProvider";

interface RegistrationFormProps {
  source: "welcome_modal" | "register_page" | "returning_banner" | "checkout";
  onSuccessClose?: () => void;
  compact?: boolean;
}

type InlinePushResult =
  | "not_requested"
  | "enabled"
  | "denied"
  | "dismissed"
  | "unsupported"
  | "failed";

function formatArabicDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("ar-EG", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function detectClientMeta(): {
  platform: "android" | "ios" | "desktop" | "unknown";
  browser: string;
  deviceLabel: string;
} {
  if (typeof navigator === "undefined") {
    return { platform: "unknown", browser: "Unknown", deviceLabel: "جهاز غير معروف" };
  }
  const ua = navigator.userAgent || "";
  const isIos = /iPad|iPhone|iPod/.test(ua);
  const isAndroid = /Android/i.test(ua);
  const platform: "android" | "ios" | "desktop" | "unknown" = isIos
    ? "ios"
    : isAndroid
    ? "android"
    : /Windows|Macintosh|Linux/i.test(ua)
    ? "desktop"
    : "unknown";

  const browser = /Edg\//i.test(ua)
    ? "Edge"
    : /Chrome\//i.test(ua)
    ? "Chrome"
    : /Firefox\//i.test(ua)
    ? "Firefox"
    : /Safari\//i.test(ua)
    ? "Safari"
    : "Browser";

  const deviceLabel = isIos
    ? `iPhone/iPad • ${browser}`
    : isAndroid
    ? `Android • ${browser}`
    : `Desktop • ${browser}`;

  return { platform, browser, deviceLabel };
}

async function subscribeBrowserPushAfterRegistration(): Promise<InlinePushResult> {
  if (
    typeof window === "undefined" ||
    !("Notification" in window) ||
    !("serviceWorker" in navigator) ||
    !("PushManager" in window)
  ) {
    return "unsupported";
  }

  try {
    let permission: NotificationPermission = Notification.permission;
    if (permission === "default") {
      permission = await Notification.requestPermission();
    }

    if (permission === "denied") return "denied";
    if (permission !== "granted") return "dismissed";

    const cfgRes = await fetch("/api/push/config", { cache: "no-store" });
    const cfg = await cfgRes.json();
    const vapidKey =
      typeof cfg?.vapidPublicKey === "string"
        ? cfg.vapidPublicKey
        : typeof cfg?.publicKey === "string"
        ? cfg.publicKey
        : "";

    if (!cfgRes.ok || !cfg?.configured || !vapidKey) {
      return "failed";
    }

    const reg =
      (await navigator.serviceWorker.getRegistration("/")) ||
      (await navigator.serviceWorker.register("/sw.js", { scope: "/" }));
    if (!reg) return "failed";

    await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<never>((_, reject) =>
        window.setTimeout(() => reject(new Error("SW_READY_TIMEOUT")), 10000)
      ),
    ]);

    const expectedKeyBytes = urlBase64ToUint8Array(vapidKey);
    let subscription = await reg.pushManager.getSubscription();

    if (subscription && subscription.options?.applicationServerKey) {
      const existingBytes = new Uint8Array(subscription.options.applicationServerKey);
      const keyMatches =
        existingBytes.length === expectedKeyBytes.length &&
        existingBytes.every((b, idx) => b === expectedKeyBytes[idx]);
      if (!keyMatches) {
        await subscription.unsubscribe().catch(() => undefined);
        subscription = null;
      }
    }

    if (!subscription) {
      subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: expectedKeyBytes,
      });
    }

    const meta = detectClientMeta();
    const saveRes = await fetch("/api/push/subscription", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subscription: subscription.toJSON(),
        platform: meta.platform,
        browser: meta.browser,
        deviceLabel: meta.deviceLabel,
      }),
    });

    const saveData = await saveRes.json().catch(() => null);
    if (!saveRes.ok || !saveData?.success) {
      return "failed";
    }

    return "enabled";
  } catch {
    return "failed";
  }
}

export function RegistrationForm({
  source,
  onSuccessClose,
  compact = false,
}: RegistrationFormProps) {
  const { setRegisteredResult } = useCustomer();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [enablePush, setEnablePush] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);

  const [errors, setErrors] = useState<CustomerRegistrationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  const [alreadyRegisteredNotice, setAlreadyRegisteredNotice] = useState<string | null>(null);
  const [successData, setSuccessData] = useState<{
    firstName: string;
    alreadyRegistered: boolean;
    coupon: PublicCouponInfo;
    pushResult: InlinePushResult;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const check = validateCustomerRegistrationInput({ fullName, phone, address });
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }

    setErrors({});
    setSubmitError(null);
    setAlreadyRegisteredNotice(null);
    setIsSubmitting(true);

    try {
      // 1. Complete registration first (issues trusted HttpOnly drs_cid cookie + welcome coupon)
      const res = await fetch("/api/customers/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: check.normalized.fullName,
          phone: check.normalized.phone,
          address: check.normalized.address,
          marketingConsent,
          source,
        }),
      });

      const data = await res.json();
      if (res.ok && data?.success && data?.requiresExistingSession) {
        setAlreadyRegisteredNotice(
          data.message ||
            "هذا الرقم مسجّل لدينا بالفعل. إذا كنت قد سجّلت من نفس المتصفح سيظهر لك خصمك تلقائياً."
        );
        return;
      }

      if (!res.ok || !data?.success || !data?.coupon) {
        if (data?.fieldErrors) {
          setErrors(data.fieldErrors as CustomerRegistrationErrors);
        }
        setSubmitError(
          data?.message || "تعذّر إتمام التسجيل حالياً. يرجى المحاولة مرة أخرى."
        );
        return;
      }

      setRegisteredResult(
        {
          firstName: data.customer.firstName,
          registeredAt: data.customer.registeredAt,
        },
        data.coupon
      );

      // 2. If (and ONLY if) user explicitly opted into Push in the form, subscribe now.
      // Any Push failure or denial NEVER fails registration or coupon issuance.
      let pushResult: InlinePushResult = "not_requested";
      if (enablePush) {
        pushResult = await subscribeBrowserPushAfterRegistration();
      }

      setSuccessData({
        firstName: data.customer.firstName,
        alreadyRegistered: Boolean(data.alreadyRegistered),
        coupon: data.coupon,
        pushResult,
      });
    } catch {
      setSubmitError("حدث خطأ في الاتصال. يرجى التحقق من الإنترنت والمحاولة مجدداً.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyCoupon = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
      void fetch("/api/analytics/event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventType: "coupon_copied", path: window.location.pathname }),
        keepalive: true,
      });
    } catch {
      // Clipboard fallback ignored
    }
  };

  if (alreadyRegisteredNotice) {
    return (
      <div className="space-y-4 text-center" data-testid="already-registered-notice">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-[#F5E8DA] border border-[#D8C1A7] flex items-center justify-center text-2xl">
          ☕
        </div>
        <h3 className="text-lg sm:text-xl font-extrabold text-[#2D1D13]">
          الرقم مسجّل بالفعل
        </h3>
        <p className="text-sm text-[#594536] leading-relaxed">{alreadyRegisteredNotice}</p>
        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <Link
            href="/shop"
            onClick={onSuccessClose}
            className="flex-1 inline-flex items-center justify-center px-5 py-3 rounded-xl bg-[#765333] hover:bg-[#594536] text-[#FAF6F0] text-sm font-bold transition-colors"
          >
            تصفح المتجر
          </Link>
          {onSuccessClose && (
            <button
              type="button"
              onClick={onSuccessClose}
              className="px-5 py-3 rounded-xl border border-[#D8C1A7] hover:bg-[#F5E8DA]/60 text-[#2D1D13] text-sm font-semibold transition-colors cursor-pointer"
            >
              إغلاق
            </button>
          )}
        </div>
      </div>
    );
  }

  if (successData) {
    const { coupon, alreadyRegistered, firstName, pushResult } = successData;
    const isActive = coupon.status === "issued";
    const isRedeemed = coupon.status === "redeemed";
    const isReserved = coupon.status === "reserved";
    const isExpired = coupon.status === "expired";

    return (
      <div className="space-y-5 text-center" data-testid="registration-success">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-[#F5E8DA] border border-[#D8C1A7] flex items-center justify-center text-2xl">
          ☕
        </div>

        <div className="space-y-1.5">
          <h3 className="text-xl sm:text-2xl font-extrabold text-[#2D1D13]">
            {alreadyRegistered
              ? `أهلاً بيك تاني يا ${firstName} ☕`
              : "أهلاً بيك في عيلة Doctor's Coffee ☕"}
          </h3>
          <p className="text-sm text-[#594536]">
            {isActive
              ? "خصمك الترحيبي جاهز!"
              : isRedeemed
              ? "تم استخدام خصمك الترحيبي في طلب سابق. شكراً لثقتك!"
              : isReserved
              ? "كوبونك الترحيبي محجوز حالياً لطلب قيد التنفيذ."
              : isExpired
              ? "انتهت صلاحية كوبونك الترحيبي، تابعنا للعروض القادمة."
              : "حسابك مسجّل لدينا بالفعل."}
          </p>
        </div>

        <div className="rounded-2xl bg-[#FAF6F0] border border-[#D8C1A7] p-5 space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#765333] text-[#FAF6F0] text-xs font-bold">
            خصم ترحيبي {coupon.discountValue}%
          </div>

          <div
            data-testid="welcome-coupon-code"
            className="text-2xl sm:text-3xl font-black tracking-wider text-[#2D1D13] font-mono select-all"
            dir="ltr"
          >
            {coupon.code}
          </div>

          <p className="text-xs text-[#594536]">
            {isExpired ? "انتهى في: " : "صالح حتى: "}
            <strong className="text-[#2D1D13]">{formatArabicDate(coupon.expiresAt)}</strong>
          </p>

          {isActive && (
            <button
              type="button"
              onClick={() => void handleCopyCoupon(coupon.code)}
              data-testid="copy-coupon-btn"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#2D1D13] hover:bg-[#765333] text-[#FAF6F0] text-sm font-bold transition-colors cursor-pointer"
            >
              {copied ? "تم نسخ الكوبون ✓" : "نسخ كود الكوبون"}
            </button>
          )}
        </div>

        {/* Honest, confirmed inline Push status feedback (only when requested during registration) */}
        {pushResult === "enabled" && (
          <div
            data-testid="register-push-status-enabled"
            className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-900 font-semibold"
          >
            ✓ تم تفعيل إشعارات Doctor’s Coffee على جهازك بنجاح.
          </div>
        )}
        {pushResult === "denied" && (
          <div
            data-testid="register-push-status-denied"
            className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900 leading-relaxed"
          >
            تم تسجيلك وحصولك على الكوبون بنجاح. لم يتم تفعيل الإشعارات لأن إذن المتصفح مرفوض حالياً — تقدر تعدّله في أي وقت من إعدادات المتصفح.
          </div>
        )}
        {pushResult === "dismissed" && (
          <div
            data-testid="register-push-status-dismissed"
            className="rounded-xl bg-[#F5E8DA]/70 border border-[#D8C1A7] px-4 py-3 text-xs text-[#594536] leading-relaxed"
          >
            تم تسجيلك بنجاح بدون تفعيل الإشعارات — تقدر تفعّلها في أي وقت لاحقاً.
          </div>
        )}
        {pushResult === "unsupported" && (
          <div
            data-testid="register-push-status-unsupported"
            className="rounded-xl bg-[#F5E8DA]/70 border border-[#D8C1A7] px-4 py-3 text-xs text-[#594536] leading-relaxed"
          >
            تم تسجيلك وحصولك على الكوبون بنجاح. متصفحك الحالي لا يدعم إشعارات الويب.
          </div>
        )}
        {pushResult === "failed" && (
          <div
            data-testid="register-push-status-failed"
            className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900 leading-relaxed"
          >
            تم تسجيلك وحصولك على الكوبون بنجاح، لكن تعذّر حفظ اشتراك الإشعارات على جهازك الآن. تقدر تحاول تاني لاحقاً من صفحة الإشعارات.
          </div>
        )}

        {isActive && (
          <p className="text-xs text-[#594536] leading-relaxed">
            طريقة الاستخدام: أضف منتجاتك للسلة، وفي صفحة إتمام الطلب أدخل الكود ليُطبّق خصم 15%
            (يُستخدم مرة واحدة، ولا يُدمج مع الخصومات التلقائية بل نختار لك الخصم الأفضل دائماً).
          </p>
        )}

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <Link
            href="/shop"
            onClick={onSuccessClose}
            className="flex-1 inline-flex items-center justify-center px-5 py-3 rounded-xl bg-[#765333] hover:bg-[#594536] text-[#FAF6F0] text-sm font-bold transition-colors"
          >
            ابدأ التسوق
          </Link>
          {onSuccessClose && (
            <button
              type="button"
              onClick={onSuccessClose}
              className="px-5 py-3 rounded-xl border border-[#D8C1A7] hover:bg-[#F5E8DA]/60 text-[#2D1D13] text-sm font-semibold transition-colors cursor-pointer"
            >
              إغلاق
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      noValidate
      className={compact ? "space-y-4" : "space-y-5"}
      data-testid="customer-registration-form"
    >
      {submitError && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm font-medium"
        >
          {submitError}
        </div>
      )}

      {/* Field 1: Full Name */}
      <div>
        <label
          htmlFor={`reg-name-${source}`}
          className="block text-xs sm:text-sm font-bold text-[#2D1D13] mb-1.5"
        >
          الاسم بالكامل <span className="text-red-600">*</span>
        </label>
        <input
          id={`reg-name-${source}`}
          name="fullName"
          type="text"
          required
          autoComplete="name"
          maxLength={100}
          value={fullName}
          onChange={(e) => {
            setFullName(e.target.value);
            if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
          }}
          placeholder="مثال: أحمد محمد"
          className={`w-full px-4 py-3 rounded-xl border bg-[#FAF6F0] text-[#2D1D13] text-sm placeholder:text-[#594536]/55 transition-colors focus-visible:outline-none focus-visible:ring-2 ${
            errors.fullName
              ? "border-red-500 focus-visible:ring-red-400"
              : "border-[#D8C1A7] focus-visible:ring-[#765333]"
          }`}
        />
        {errors.fullName && (
          <p className="text-xs text-red-700 mt-1 font-medium">{errors.fullName}</p>
        )}
      </div>

      {/* Field 2: Mobile Phone */}
      <div>
        <label
          htmlFor={`reg-phone-${source}`}
          className="block text-xs sm:text-sm font-bold text-[#2D1D13] mb-1.5"
        >
          رقم الموبايل <span className="text-red-600">*</span>
        </label>
        <input
          id={`reg-phone-${source}`}
          name="phone"
          type="tel"
          inputMode="numeric"
          dir="ltr"
          required
          autoComplete="tel"
          maxLength={15}
          value={phone}
          onChange={(e) => {
            setPhone(normalizeDigits(e.target.value));
            if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
          }}
          placeholder="01XXXXXXXXX"
          className={`w-full px-4 py-3 rounded-xl border bg-[#FAF6F0] text-[#2D1D13] text-sm text-right placeholder:text-[#594536]/55 transition-colors focus-visible:outline-none focus-visible:ring-2 ${
            errors.phone
              ? "border-red-500 focus-visible:ring-red-400"
              : "border-[#D8C1A7] focus-visible:ring-[#765333]"
          }`}
        />
        {errors.phone && (
          <p className="text-xs text-red-700 mt-1 font-medium">{errors.phone}</p>
        )}
      </div>

      {/* Field 3: Address */}
      <div>
        <label
          htmlFor={`reg-address-${source}`}
          className="block text-xs sm:text-sm font-bold text-[#2D1D13] mb-1.5"
        >
          العنوان <span className="text-red-600">*</span>
        </label>
        <textarea
          id={`reg-address-${source}`}
          name="address"
          rows={2}
          required
          autoComplete="street-address"
          maxLength={300}
          value={address}
          onChange={(e) => {
            setAddress(e.target.value);
            if (errors.address) setErrors((prev) => ({ ...prev, address: undefined }));
          }}
          placeholder="مثال: المنطقة الرابعة — شارع الجامعة — بجوار..."
          className={`w-full px-4 py-3 rounded-xl border bg-[#FAF6F0] text-[#2D1D13] text-sm placeholder:text-[#594536]/55 transition-colors resize-none focus-visible:outline-none focus-visible:ring-2 ${
            errors.address
              ? "border-red-500 focus-visible:ring-red-400"
              : "border-[#D8C1A7] focus-visible:ring-[#765333]"
          }`}
        />
        {errors.address && (
          <p className="text-xs text-red-700 mt-1 font-medium">{errors.address}</p>
        )}
      </div>

      {/* Approved Optional Inline Push Notifications Box (unchecked by default, independent of marketingConsent) */}
      <div
        data-testid="register-push-optin-box"
        className="rounded-2xl bg-[#F5E8DA]/75 border border-[#B99A79]/70 p-4 space-y-2.5 text-right"
      >
        <div className="space-y-1">
          <p className="text-sm font-extrabold text-[#2D1D13]">
            خليك أول واحد يعرف بعروضنا ❤️
          </p>
          <p className="text-xs text-[#594536] leading-relaxed">
            فعّل إشعارات Doctor’s Coffee عشان يوصلك كل جديد، العروض الخاصة والهدايا أول بأول.
          </p>
        </div>

        <label className="flex items-start gap-2.5 cursor-pointer select-none pt-0.5">
          <input
            type="checkbox"
            checked={enablePush}
            onChange={(e) => setEnablePush(e.target.checked)}
            data-testid="register-push-optin-checkbox"
            className="mt-0.5 w-4 h-4 rounded border-[#765333] accent-[#2D1D13] shrink-0 cursor-pointer"
          />
          <span className="text-xs sm:text-[13px] font-bold text-[#2D1D13] leading-relaxed">
            أرغب في تفعيل إشعارات Doctor’s Coffee على جهازي.
          </span>
        </label>

        <p className="text-[11px] text-[#594536]/85">
          اختيارك اختياري، وتقدر تغيّره في أي وقت.
        </p>
      </div>

      {/* Separate, optional, unchecked general marketing consent */}
      <label className="flex items-start gap-2.5 cursor-pointer select-none pt-0.5">
        <input
          type="checkbox"
          checked={marketingConsent}
          onChange={(e) => setMarketingConsent(e.target.checked)}
          data-testid="register-marketing-consent-checkbox"
          className="mt-0.5 w-4 h-4 rounded border-[#B99A79] accent-[#765333] shrink-0 cursor-pointer"
        />
        <span className="text-xs text-[#594536] leading-relaxed">
          أوافق اختيارياً على استلام العروض والتنبيهات الخاصة من Doctor&apos;s Coffee.
        </span>
      </label>

      <button
        type="submit"
        disabled={isSubmitting}
        data-testid="submit-registration-btn"
        className="w-full py-3.5 px-5 rounded-xl bg-[#2D1D13] hover:bg-[#765333] disabled:opacity-60 disabled:cursor-not-allowed text-[#FAF6F0] text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
      >
        {isSubmitting ? (
          <>
            <span className="inline-block w-4 h-4 border-2 border-[#FAF6F0] border-t-transparent rounded-full animate-spin" />
            <span>جاري تجهيز خصمك...</span>
          </>
        ) : (
          <span>احصل على خصمك 15% الآن</span>
        )}
      </button>

      <p className="text-[11px] text-center text-[#594536]/80">
        بياناتك محمية ومخصصة فقط لخدمتك وتطبيق خصمك الترحيبي.
      </p>
    </form>
  );
}
