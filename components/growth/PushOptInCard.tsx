"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";

const PUSH_DISMISS_KEY = "drs_push_prompt_dismissed_at";
const PUSH_DISMISS_DAYS = 14;

export interface CustomerDeviceItem {
  id: string;
  platform: string | null;
  browser: string | null;
  deviceLabel: string | null;
  status: string;
  createdAt: string;
  lastSuccessAt: string | null;
}

type SupportState =
  | "loading"
  | "supported"
  | "unsupported"
  | "ios_install_required"
  | "not_configured";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function detectClientMeta(): {
  platform: "android" | "ios" | "desktop" | "unknown";
  browser: string;
  deviceLabel: string;
  isIos: boolean;
  isStandalone: boolean;
} {
  if (typeof window === "undefined") {
    return {
      platform: "unknown",
      browser: "unknown",
      deviceLabel: "متصفح غير معروف",
      isIos: false,
      isStandalone: false,
    };
  }
  const ua = window.navigator.userAgent;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);

  const platform: "android" | "ios" | "desktop" | "unknown" = isIos
    ? "ios"
    : isAndroid
    ? "android"
    : "desktop";

  let browser = "Browser";
  if (/Edg/i.test(ua)) browser = "Edge";
  else if (/Firefox/i.test(ua)) browser = "Firefox";
  else if (/Chrome|CriOS/i.test(ua)) browser = "Chrome";
  else if (/Safari/i.test(ua)) browser = "Safari";

  const platformAr = isIos ? "iPhone / iPad" : isAndroid ? "Android" : "كمبيوتر";
  return {
    platform,
    browser,
    deviceLabel: `${browser} — ${platformAr}`,
    isIos,
    isStandalone,
  };
}

interface PushOptInCardProps {
  compact?: boolean;
  showManageLink?: boolean;
  respectDismissal?: boolean;
}

export function PushOptInCard({
  compact = false,
  showManageLink = true,
  respectDismissal = false,
}: PushOptInCardProps) {
  const [supportState, setSupportState] = useState<SupportState>("loading");
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [vapidPublicKey, setVapidPublicKey] = useState<string | null>(null);
  const [devices, setDevices] = useState<CustomerDeviceItem[]>([]);
  const [hasCurrentDeviceSub, setHasCurrentDeviceSub] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: "success" | "error" | "info"; text: string } | null>(null);
  const [dismissed, setDismissed] = useState(false);

  const refreshState = useCallback(async () => {
    if (typeof window === "undefined") return;

    if (respectDismissal) {
      try {
        const raw = window.localStorage.getItem(PUSH_DISMISS_KEY);
        if (raw && (Date.now() - Number(raw)) / 86400000 < PUSH_DISMISS_DAYS) {
          setDismissed(true);
          return;
        }
      } catch {
        // ignore
      }
    }

    const meta = detectClientMeta();
    if (meta.isIos && !meta.isStandalone) {
      setSupportState("ios_install_required");
      return;
    }

    const hasApis =
      "Notification" in window &&
      "serviceWorker" in navigator &&
      "PushManager" in window;

    if (!hasApis) {
      setSupportState("unsupported");
      return;
    }

    setPermission(window.Notification.permission);

    try {
      const [cfgRes, subRes] = await Promise.all([
        fetch("/api/push/config", { cache: "no-store" }),
        fetch("/api/push/subscription", { cache: "no-store" }),
      ]);
      const cfg = await cfgRes.json();
      const subData = await subRes.json();

      if (!cfg?.configured || !cfg?.vapidPublicKey) {
        setSupportState("not_configured");
        return;
      }

      setVapidPublicKey(cfg.vapidPublicKey);
      setDevices(Array.isArray(subData?.devices) ? subData.devices : []);

      // Check whether this browser currently holds a PushSubscription
      try {
        const reg = await navigator.serviceWorker.getRegistration("/");
        const currentSub = reg ? await reg.pushManager.getSubscription() : null;
        setHasCurrentDeviceSub(Boolean(currentSub) && (subData?.devices?.length ?? 0) > 0);
      } catch {
        setHasCurrentDeviceSub(false);
      }

      setSupportState("supported");
    } catch {
      setSupportState("not_configured");
    }
  }, [respectDismissal]);

  useEffect(() => {
    void refreshState();
  }, [refreshState]);

  const handleEnable = async () => {
    if (busy || !vapidPublicKey) return;
    setBusy(true);
    setFeedback(null);

    try {
      // Explicit user-initiated permission prompt ONLY
      const result = await window.Notification.requestPermission();
      setPermission(result);

      if (result === "denied") {
        setFeedback({
          tone: "info",
          text: "تم رفض إذن الإشعارات. لن نكرر الطلب، ويمكنك تفعيلها لاحقاً من إعدادات المتصفح.",
        });
        return;
      }

      if (result !== "granted") {
        return;
      }

      const reg =
        (await navigator.serviceWorker.getRegistration("/")) ||
        (await navigator.serviceWorker.register("/sw.js", { scope: "/" }));

      if (!reg) {
        setFeedback({
          tone: "error",
          text: "الـ Service Worker غير جاهز حالياً. يرجى تحديث الصفحة والمحاولة مجدداً.",
        });
        return;
      }

      await navigator.serviceWorker.ready;
      const expectedKeyBytes = urlBase64ToUint8Array(vapidPublicKey);
      let subscription = await reg.pushManager.getSubscription();

      // If an existing browser subscription was created with a different VAPID key, rotate it cleanly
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
          applicationServerKey: expectedKeyBytes as BufferSource,
        });
      }

      const meta = detectClientMeta();
      const res = await fetch("/api/push/subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscription: subscription.toJSON(),
          platform: meta.platform,
          browser: meta.browser,
          deviceLabel: meta.deviceLabel,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data?.success) {
        setFeedback({
          tone: "error",
          text: data?.message || "تعذّر تفعيل الإشعارات حالياً. يرجى المحاولة مرة أخرى.",
        });
        return;
      }

      setHasCurrentDeviceSub(true);
      setFeedback({
        tone: "success",
        text: "تم تفعيل إشعارات Doctor's Coffee على هذا الجهاز بنجاح ☕",
      });
      await refreshState();
    } catch {
      setFeedback({
        tone: "error",
        text: "حدث خطأ أثناء الاتصال بخدمة الإشعارات. يرجى التحقق من الإنترنت والمحاولة مجدداً.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleUnsubscribeCurrent = async () => {
    if (busy) return;
    setBusy(true);
    setFeedback(null);

    try {
      const reg = await navigator.serviceWorker.getRegistration("/");
      const currentSub = reg ? await reg.pushManager.getSubscription() : null;
      const endpoint = currentSub?.endpoint;

      if (endpoint) {
        await fetch("/api/push/subscription", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint }),
        });
      }

      if (currentSub) {
        await currentSub.unsubscribe();
      }

      setHasCurrentDeviceSub(false);
      setFeedback({
        tone: "info",
        text: "تم إيقاف الإشعارات على هذا الجهاز. لم تتغير موافقتك التسويقية العامة.",
      });
      await refreshState();
    } catch {
      setFeedback({
        tone: "error",
        text: "تعذّر إلغاء الاشتراك حالياً. يرجى المحاولة لاحقاً.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleRevokeDevice = async (subscriptionId: string) => {
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/push/subscription", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscriptionId }),
      });
      if (res.ok) {
        setFeedback({ tone: "info", text: "تم إزالة الجهاز من قائمة الإشعارات." });
        await refreshState();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(PUSH_DISMISS_KEY, String(Date.now()));
    } catch {
      // ignore
    }
  };

  if (dismissed || supportState === "loading") return null;

  return (
    <div
      data-testid="push-opt-in-card"
      className={`rounded-2xl border border-[#D8C1A7] bg-[#F5E8DA]/60 text-right ${
        compact ? "p-4 space-y-3" : "p-5 sm:p-6 space-y-4"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h3 className="text-sm sm:text-base font-extrabold text-[#2D1D13]">
            إشعارات العروض والتحديثات
          </h3>
          <p className="text-xs text-[#594536] leading-relaxed">
            استلم تنبيهاً فورياً عند إطلاق عروض القهوة المختصة أو توفر توليفات جديدة — ويمكنك
            إيقافها في أي وقت.
          </p>
        </div>
        {compact && !hasCurrentDeviceSub && (
          <button
            type="button"
            onClick={handleDismiss}
            className="text-xs text-[#594536] hover:text-[#2D1D13] font-semibold shrink-0 cursor-pointer"
          >
            لاحقاً
          </button>
        )}
      </div>

      {supportState === "ios_install_required" && (
        <p className="text-xs text-[#594536] bg-[#FAF6F0] border border-[#D8C1A7] rounded-xl p-3 leading-relaxed">
          على أجهزة iPhone / iPad، يتطلب تفعيل الإشعارات تثبيت التطبيق أولاً عبر زر{" "}
          <strong>المشاركة (Share)</strong> ثم <strong>«إضافة إلى الشاشة الرئيسية»</strong> وفتح
          التطبيق من الشاشة الرئيسية.
        </p>
      )}

      {supportState === "unsupported" && (
        <p className="text-xs text-[#594536] bg-[#FAF6F0] border border-[#D8C1A7] rounded-xl p-3">
          متصفحك الحالي لا يدعم إشعارات الويب (Web Push). يمكنك متابعة عروضنا من المتجر مباشرة.
        </p>
      )}

      {supportState === "not_configured" && (
        <p className="text-xs text-[#594536] bg-[#FAF6F0] border border-[#D8C1A7] rounded-xl p-3">
          تنبيهات العروض غير متاحة على هذا المتصفح حالياً — تقدر تتابع أحدث عروضنا من المتجر مباشرة.
        </p>
      )}

      {supportState === "supported" && (
        <div className="space-y-3">
          {permission === "denied" ? (
            <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-3 leading-relaxed">
              تم حظر الإشعارات في إعدادات المتصفح. لتفعيلها، اسمح بالإشعارات لموقع Doctor&apos;s
              Coffee من إعدادات المتصفح ثم أعد تحميل الصفحة.
            </p>
          ) : hasCurrentDeviceSub ? (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#FAF6F0] border border-[#D8C1A7] rounded-xl p-3">
              <span className="text-xs font-bold text-emerald-800">
                ✓ الإشعارات مفعّلة على هذا الجهاز
              </span>
              <button
                type="button"
                onClick={() => void handleUnsubscribeCurrent()}
                disabled={busy}
                data-testid="push-unsubscribe-btn"
                className="px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                {busy ? "جاري الإيقاف..." : "إلغاء الاشتراك"}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleEnable()}
                disabled={busy}
                data-testid="push-enable-btn"
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#2D1D13] hover:bg-[#765333] text-[#FAF6F0] text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                {busy ? "جاري التفعيل..." : "فعّل الإشعارات"}
              </button>
              {compact && (
                <button
                  type="button"
                  onClick={handleDismiss}
                  className="py-2.5 px-3 rounded-xl border border-[#D8C1A7] bg-[#FAF6F0] hover:bg-white text-[#594536] text-xs font-semibold cursor-pointer"
                >
                  لاحقاً
                </button>
              )}
            </div>
          )}

          {!compact && devices.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-[#D8C1A7]/80">
              <p className="text-xs font-bold text-[#2D1D13]">
                أجهزتك المفعّلة ({devices.length}):
              </p>
              <div className="space-y-1.5">
                {devices.map((dev) => (
                  <div
                    key={dev.id}
                    className="flex items-center justify-between gap-2 bg-[#FAF6F0] border border-[#D8C1A7] rounded-xl px-3 py-2 text-xs"
                  >
                    <span className="font-semibold text-[#2D1D13]">
                      {dev.deviceLabel || `${dev.browser || "متصفح"} — ${dev.platform || "جهاز"}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleRevokeDevice(dev.id)}
                      disabled={busy}
                      className="text-red-700 hover:underline font-semibold cursor-pointer disabled:opacity-50"
                    >
                      إزالة
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {feedback && (
        <p
          role="status"
          className={`text-xs rounded-xl px-3 py-2 border ${
            feedback.tone === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : feedback.tone === "error"
              ? "bg-red-50 border-red-200 text-red-700"
              : "bg-[#FAF6F0] border-[#D8C1A7] text-[#594536]"
          }`}
        >
          {feedback.text}
        </p>
      )}

      {showManageLink && compact && (
        <div className="text-left">
          <Link
            href="/notifications"
            className="text-[11px] font-bold text-[#765333] hover:underline"
          >
            إدارة إعدادات الإشعارات ←
          </Link>
        </div>
      )}
    </div>
  );
}
