"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useCustomer } from "@/components/growth/CustomerProvider";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const DISMISS_KEY = "drs_coffee_pwa_dismissed_at";
const DISMISS_DAYS = 14;
const DELAY_MS = 12000;
const SCROLL_TRIGGER_PX = 380;

function isDismissedRecently(): boolean {
  try {
    const raw = window.localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    if (!Number.isFinite(ts)) return false;
    const elapsedDays = (Date.now() - ts) / (1000 * 60 * 60 * 24);
    return elapsedDays < DISMISS_DAYS;
  } catch {
    return false;
  }
}

function isRunningStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    nav.standalone === true
  );
}

function detectIosSafari(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|OPiOS|EdgiOS/.test(ua);
  return isIos && isSafari;
}

export function PwaInstallPrompt() {
  const pathname = usePathname();
  const { isRegisterModalOpen } = useCustomer();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [eligibleByEngagement, setEligibleByEngagement] = useState(false);
  const [dismissed, setDismissed] = useState(true);
  const [installed, setInstalled] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [updatingApp, setUpdatingApp] = useState(false);

  // Never show on admin, checkout, cart, register, or while registration modal is open
  const isSuppressedRoute =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/cart") ||
    pathname.startsWith("/register") ||
    isRegisterModalOpen;

  // 1. Register Service Worker safely once & surface non-disruptive update prompt
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

    let refreshing = false;
    const onControllerChange = () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);

    const registerSw = async () => {
      try {
        const existing = await navigator.serviceWorker.getRegistration("/");
        const reg = existing || (await navigator.serviceWorker.register("/sw.js", { scope: "/" }));
        if (reg.waiting && navigator.serviceWorker.controller) {
          setWaitingWorker(reg.waiting);
        }
        reg.addEventListener("updatefound", () => {
          const nextWorker = reg.installing;
          if (!nextWorker) return;
          nextWorker.addEventListener("statechange", () => {
            if (nextWorker.state === "installed" && navigator.serviceWorker.controller) {
              setWaitingWorker(nextWorker);
            }
          });
        });
      } catch {
        // Silent fail if browser blocks SW in private mode
      }
    };

    void registerSw();
    return () => {
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
    };
  }, []);

  // 2. Detect standalone mode, dismissal state, beforeinstallprompt, and iOS Safari
  useEffect(() => {
    if (typeof window === "undefined") return;

    if (isRunningStandalone()) {
      setInstalled(true);
      setDismissed(true);
      return;
    }

    setDismissed(isDismissedRecently());

    if (detectIosSafari()) {
      setShowIosGuide(true);
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
      setShowIosGuide(false);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  // 3. Wait until visitor has explored (12s delay OR 380px scroll) — never block first Hero frame
  useEffect(() => {
    if (typeof window === "undefined" || installed || dismissed) return;

    const timer = window.setTimeout(() => {
      setEligibleByEngagement(true);
    }, DELAY_MS);

    const onScroll = () => {
      if (window.scrollY >= SCROLL_TRIGGER_PX) {
        setEligibleByEngagement(true);
        window.removeEventListener("scroll", onScroll);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [installed, dismissed]);

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // Ignore storage errors
    }
  };

  const handleInstallClick = async () => {
    if (!deferredPrompt || installing) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        setInstalled(true);
      } else {
        handleDismiss();
      }
      setDeferredPrompt(null);
    } catch {
      // Keep banner dismissible if prompt fails
    } finally {
      setInstalling(false);
    }
  };

  const handleApplyUpdate = () => {
    if (!waitingWorker || updatingApp) return;
    setUpdatingApp(true);
    waitingWorker.postMessage({ type: "SKIP_WAITING" });
  };

  const canShowNative = Boolean(deferredPrompt);
  const canShow =
    !isSuppressedRoute &&
    !installed &&
    !dismissed &&
    eligibleByEngagement &&
    (canShowNative || showIosGuide);

  if (waitingWorker && !pathname.startsWith("/admin")) {
    return (
      <aside
        role="status"
        aria-label="تحديث متاح للتطبيق"
        data-testid="pwa-update-banner"
        className="fixed bottom-4 left-4 right-4 sm:right-auto sm:w-[340px] z-50 rounded-2xl bg-[#2D1D13] text-[#FAF6F0] border border-[#B99A79]/50 p-4 shadow-xl text-right"
      >
        <p className="text-xs sm:text-sm font-bold">يتوفر تحديث جديد لتطبيق Doctor&apos;s Coffee</p>
        <p className="text-[11px] text-[#F5E8DA]/85 mt-1">
          حدّث الآن للحصول على أحدث المزايا دون فقدان سلة المشتريات أو بياناتك.
        </p>
        <div className="flex items-center gap-2 mt-3">
          <button
            type="button"
            onClick={handleApplyUpdate}
            disabled={updatingApp}
            className="flex-1 py-2 px-3 rounded-xl bg-[#F5E8DA] hover:bg-white text-[#2D1D13] text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
          >
            {updatingApp ? "جاري التحديث..." : "تحديث الآن"}
          </button>
          <button
            type="button"
            onClick={() => setWaitingWorker(null)}
            className="py-2 px-3 rounded-xl text-[#D8C1A7] hover:bg-white/10 text-xs font-semibold cursor-pointer"
          >
            لاحقاً
          </button>
        </div>
      </aside>
    );
  }

  if (!canShow) return null;

  return (
    <aside
      role="region"
      aria-label="تثبيت تطبيق Doctor's Coffee"
      data-testid="pwa-install-banner"
      className="fixed bottom-4 right-4 sm:right-6 z-40 w-[calc(100vw-5.5rem)] max-w-[340px] rounded-2xl bg-[#FAF6F0] border border-[#D8C1A7] shadow-[0_12px_36px_rgba(45,29,19,0.22)] p-4 text-right transition-all duration-300"
    >
      <div className="flex items-start gap-3">
        <div className="relative w-12 h-12 rounded-xl overflow-hidden border border-[#D8C1A7] bg-[#F5E8DA] shrink-0">
          <Image
            src="/icons/icon-192x192.png"
            alt="أيقونة تطبيق Doctor's Coffee"
            fill
            sizes="48px"
            className="object-contain"
          />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-sm font-extrabold text-[#2D1D13] leading-snug">
              خلّي Doctor&apos;s Coffee أقرب ليك
            </h2>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="إغلاق إشعار التثبيت"
              className="w-6 h-6 rounded-lg text-[#594536] hover:bg-[#F5E8DA] flex items-center justify-center text-base font-bold shrink-0 cursor-pointer"
            >
              ×
            </button>
          </div>

          {canShowNative ? (
            <>
              <p className="text-xs text-[#594536] mt-1 leading-relaxed">
                ثبّت التطبيق واستمتع بتجربة أسرع وأسهل.
              </p>
              <div className="flex items-center gap-2 mt-3">
                <button
                  type="button"
                  onClick={handleInstallClick}
                  disabled={installing}
                  data-testid="pwa-install-btn"
                  className="flex-1 min-h-[38px] px-3.5 py-2 rounded-xl bg-[#765333] hover:bg-[#A87545] text-[#FAF6F0] text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {installing ? "جاري التثبيت..." : "ثبّت التطبيق"}
                </button>
                <button
                  type="button"
                  onClick={handleDismiss}
                  className="min-h-[38px] px-3 py-2 rounded-xl border border-[#D8C1A7] bg-white hover:bg-[#F5E8DA] text-[#594536] text-xs font-semibold transition-colors cursor-pointer"
                >
                  لاحقاً
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="text-xs text-[#594536] mt-1 leading-relaxed">
                لتثبيت التطبيق على iPhone: اضغط على زر <strong>المشاركة (Share)</strong> ثم اختر{" "}
                <strong>«إضافة إلى الشاشة الرئيسية»</strong>.
              </p>
              <div className="mt-2.5 flex justify-end">
                <button
                  type="button"
                  onClick={handleDismiss}
                  className="px-3 py-1.5 rounded-lg border border-[#D8C1A7] bg-white hover:bg-[#F5E8DA] text-[#594536] text-xs font-semibold cursor-pointer"
                >
                  لاحقاً
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </aside>
  );
}
