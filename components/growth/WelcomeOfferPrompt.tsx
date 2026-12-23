"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCustomer } from "./CustomerProvider";
import { useCart } from "@/lib/context/CartContext";
import { RegistrationForm } from "./RegistrationForm";

const DISMISS_KEY = "drs_welcome_dismissed_at";
const RETURNING_HIDE_KEY = "drs_returning_hidden_session";
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const POPUP_DELAY_MS = 2000; // ~2 seconds after page ready

function wasRecentlyDismissed(): boolean {
  try {
    const raw = window.localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    if (Number.isNaN(ts)) return false;
    return Date.now() - ts < DISMISS_COOLDOWN_MS;
  } catch {
    return false;
  }
}

function formatShortArabicDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("ar-EG", {
      month: "long",
      day: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function WelcomeOfferPrompt() {
  const pathname = usePathname();
  const router = useRouter();
  const { isDrawerOpen } = useCart();
  const {
    recognized,
    isLoaded,
    customer,
    coupon,
    isRegisterModalOpen,
    registerSource,
    closeRegisterModal,
  } = useCustomer();

  const [showInvite, setShowInvite] = useState(false);
  const [showReturning, setShowReturning] = useState(false);
  const [copiedReturning, setCopiedReturning] = useState(false);

  const isExcludedRoute =
    !pathname ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/cart") ||
    pathname.startsWith("/register");

  const hasWelcomeCoupon = Boolean(coupon?.code);

  const handleDismissInvite = useCallback(() => {
    setShowInvite(false);
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // ignore
    }
    void fetch("/api/analytics/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventType: "welcome_dismissed", path: pathname }),
      keepalive: true,
    });
  }, [pathname]);

  // Show Luxury Promotional Popup ~2s after page is ready for new, unrecognized visitors
  useEffect(() => {
    if (
      !isLoaded ||
      recognized ||
      hasWelcomeCoupon ||
      isExcludedRoute ||
      isRegisterModalOpen ||
      isDrawerOpen
    ) {
      setShowInvite(false);
      return;
    }
    if (wasRecentlyDismissed()) return;

    let timer: number | undefined;
    let cancelled = false;

    const scheduleShow = () => {
      if (cancelled) return;
      timer = window.setTimeout(() => {
        if (cancelled) return;
        setShowInvite(true);
        void fetch("/api/analytics/event", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ eventType: "welcome_shown", path: pathname }),
          keepalive: true,
        });
      }, POPUP_DELAY_MS);
    };

    if (document.readyState === "complete" || document.readyState === "interactive") {
      scheduleShow();
    } else {
      window.addEventListener("DOMContentLoaded", scheduleShow, { once: true });
    }

    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
      window.removeEventListener("DOMContentLoaded", scheduleShow);
    };
  }, [
    isLoaded,
    recognized,
    hasWelcomeCoupon,
    isExcludedRoute,
    isRegisterModalOpen,
    isDrawerOpen,
    pathname,
  ]);

  // Escape key closes Welcome Popup cleanly
  useEffect(() => {
    if (!showInvite) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleDismissInvite();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [showInvite, handleDismissInvite]);

  // Tasteful returning-customer greeting (once per session unless dismissed)
  useEffect(() => {
    if (!isLoaded || !recognized || isExcludedRoute || isRegisterModalOpen || isDrawerOpen) {
      setShowReturning(false);
      return;
    }
    try {
      if (window.sessionStorage.getItem(RETURNING_HIDE_KEY) === "1") return;
    } catch {
      // ignore
    }
    const timer = window.setTimeout(() => setShowReturning(true), 600);
    return () => window.clearTimeout(timer);
  }, [isLoaded, recognized, isExcludedRoute, isRegisterModalOpen, isDrawerOpen]);

  const handlePrimaryCta = () => {
    setShowInvite(false);
    router.push("/register");
  };

  const handleDismissReturning = () => {
    setShowReturning(false);
    try {
      window.sessionStorage.setItem(RETURNING_HIDE_KEY, "1");
    } catch {
      // ignore
    }
  };

  const handleCopyReturningCoupon = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedReturning(true);
      setTimeout(() => setCopiedReturning(false), 2000);
      void fetch("/api/analytics/event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventType: "coupon_copied", path: pathname }),
        keepalive: true,
      });
    } catch {
      // ignore
    }
  };

  return (
    <>
      {/* 1. Luxury Coffee Brand Promotional Welcome Popup */}
      {showInvite &&
        !recognized &&
        !hasWelcomeCoupon &&
        !isRegisterModalOpen &&
        !isDrawerOpen &&
        !isExcludedRoute && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="drs-welcome-popup-heading"
            data-testid="welcome-offer-prompt"
            dir="rtl"
            onClick={(e) => {
              if (e.target === e.currentTarget) handleDismissInvite();
            }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#2D1D13]/60 backdrop-blur-[3px] animate-drs-overlay"
          >
            <div className="relative w-full max-w-[440px] overflow-hidden rounded-[26px] bg-[#FAF6F0] text-[#2D1D13] border border-[#D8C1A7] shadow-[0_24px_70px_rgba(45,29,19,0.42)] animate-drs-popup">
              {/* Top Espresso & Gold Accent Header Band */}
              <div className="relative bg-gradient-to-br from-[#2D1D13] via-[#3A2518] to-[#594536] px-6 pt-6 pb-8 text-center text-[#FAF6F0] overflow-hidden">
                {/* Subtle Decorative Coffee Ring */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full border border-[#B99A79]/20"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-16 -left-10 w-44 h-44 rounded-full bg-[#B99A79]/10 blur-2xl"
                />

                {/* Close Button */}
                <button
                  type="button"
                  onClick={handleDismissInvite}
                  data-testid="welcome-close-btn"
                  aria-label="إغلاق رسالة الترحيب"
                  className="absolute top-3.5 left-3.5 w-9 h-9 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 text-[#F5E8DA] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8C1A7]"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.3"
                    aria-hidden="true"
                  >
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>

                {/* Approved Brand Label */}
                <p
                  dir="ltr"
                  className="animate-drs-stagger-1 font-editorial text-[11px] sm:text-xs font-semibold uppercase tracking-[0.16em] text-[#D8C1A7] px-6"
                >
                  A LITTLE GIFT FROM DOCTOR’S COFFEE ☕
                </p>

                {/* Approved Main Heading */}
                <h2
                  id="drs-welcome-popup-heading"
                  className="animate-drs-stagger-1 mt-2.5 text-2xl sm:text-[1.7rem] font-extrabold text-[#FAF6F0] leading-tight"
                >
                  نورت Doctor’s Coffee ❤️
                </h2>
              </div>

              {/* Body Content */}
              <div className="relative z-10 px-6 sm:px-7 pb-6 sm:pb-7 -mt-4 text-center space-y-5">
                {/* Highlighted 15% Offer Emblem */}
                <div className="animate-drs-stagger-2 inline-flex flex-col items-center justify-center px-6 py-3 rounded-2xl bg-[#F5E8DA] border-2 border-[#B99A79]/70 shadow-[0_8px_22px_rgba(45,29,19,0.12)]">
                  <span className="text-2xl sm:text-[1.75rem] font-black text-[#765333] tracking-tight leading-none">
                    خصم 15% ليك!
                  </span>
                </div>

                {/* Approved Description */}
                <p className="animate-drs-stagger-2 text-sm sm:text-[15px] text-[#594536] leading-[1.8] max-w-[34ch] mx-auto">
                  أول طلب ليك معانا يستاهل بداية أحلى. استمتع بخصم ترحيبي على اختياراتك المفضلة.
                </p>

                {/* Actions */}
                <div className="animate-drs-stagger-3 space-y-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handlePrimaryCta}
                    data-testid="welcome-cta-btn"
                    className="w-full min-h-[50px] py-3.5 px-5 rounded-xl bg-[#2D1D13] hover:bg-[#765333] active:scale-[0.985] text-[#FAF6F0] text-sm sm:text-[15px] font-extrabold shadow-[0_10px_24px_rgba(45,29,19,0.22)] transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#765333] focus-visible:ring-offset-2"
                  >
                    سجّل واستفيد بالخصم 🎁
                  </button>

                  <button
                    type="button"
                    onClick={handleDismissInvite}
                    data-testid="welcome-dismiss-btn"
                    className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-transparent hover:bg-[#F5E8DA] active:scale-[0.99] text-[#594536] hover:text-[#2D1D13] border border-[#D8C1A7] text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B99A79]"
                  >
                    استكشف المنيو الأول
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      {/* 2. Returning Registered Customer Welcome & Shopping Encouragement Card */}
      {showReturning && recognized && customer && !isRegisterModalOpen && !isDrawerOpen && !isExcludedRoute && (
        <aside
          aria-label="رسالة ترحيب بالعميل المسجل"
          data-testid="returning-customer-greeting"
          dir="rtl"
          className="fixed bottom-4 right-4 left-4 sm:left-auto sm:right-6 sm:bottom-6 sm:w-[365px] z-30 overflow-hidden rounded-2xl bg-[#FAF6F0] text-[#2D1D13] border border-[#D8C1A7] shadow-[0_18px_45px_rgba(45,29,19,0.22)] animate-drs-popup"
        >
          {/* Warm Espresso Top Strip */}
          <div className="relative bg-gradient-to-l from-[#2D1D13] to-[#594536] px-4 py-3 text-[#FAF6F0]">
            <button
              type="button"
              onClick={handleDismissReturning}
              data-testid="returning-dismiss-btn"
              aria-label="إغلاق رسالة الترحيب"
              className="absolute top-2.5 left-2.5 w-7 h-7 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 text-[#F5E8DA] transition-colors cursor-pointer"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
            <p className="font-editorial text-[10px] uppercase tracking-[0.14em] text-[#D8C1A7] text-right pl-9" dir="ltr">
              WELCOME BACK • DOCTOR’S COFFEE ☕
            </p>
            <p className="text-sm sm:text-base font-extrabold text-[#FAF6F0] mt-0.5 pl-7">
              نورتنا تاني يا {customer.firstName} ❤️
            </p>
          </div>

          <div className="p-4 space-y-3">
            {coupon?.status === "issued" ? (
              <p className="text-xs sm:text-[13px] text-[#594536] leading-relaxed">
                خصمك الترحيبي <strong className="text-[#765333]">{coupon.discountValue}%</strong> لسه مستنيك لحد{" "}
                <strong className="text-[#2D1D13]">{formatShortArabicDate(coupon.expiresAt)}</strong> — اختار قهوتك المفضلة واستفيد بيه دلوقتي!
              </p>
            ) : coupon?.status === "reserved" ? (
              <p className="text-xs sm:text-[13px] text-[#594536] leading-relaxed">
                كوبونك الترحيبي محجوز حالياً لطلبك قيد التنفيذ — تقدر تكمّل تصفح أحدث توليفاتنا ومشروباتنا الطازجة.
              </p>
            ) : (
              <p className="text-xs sm:text-[13px] text-[#594536] leading-relaxed">
                وحشتنا قهوتك! توليفاتنا المحمّصة طازج ومشروباتنا جاهزة ليك — اختار مزاجك النهاردة واطلب بسهولة.
              </p>
            )}

            {coupon?.status === "issued" && (
              <button
                type="button"
                onClick={() => void handleCopyReturningCoupon(coupon.code)}
                className="w-full flex items-center justify-between gap-2 py-2 px-3 rounded-xl bg-[#F5E8DA] hover:bg-[#D8C1A7]/60 border border-[#B99A79]/60 text-[#2D1D13] text-xs font-bold transition-colors cursor-pointer"
              >
                <span>{copiedReturning ? "تم نسخ الكود ✓" : "انسخ كود الخصم"}</span>
                <span className="font-mono bg-[#2D1D13] text-[#FAF6F0] px-2 py-0.5 rounded-md text-[11px]" dir="ltr">
                  {coupon.code}
                </span>
              </button>
            )}

            {/* Shopping Encouragement CTAs (Always visible for registered customers) */}
            <div className="flex items-center gap-2 pt-0.5">
              <Link
                href="/shop"
                onClick={handleDismissReturning}
                data-testid="returning-shop-cta"
                className="flex-1 py-2.5 px-3.5 rounded-xl bg-[#2D1D13] hover:bg-[#765333] text-[#FAF6F0] text-xs font-extrabold text-center transition-colors"
              >
                اطلب قهوتك دلوقتي ←
              </Link>
              <Link
                href="/drinks"
                onClick={handleDismissReturning}
                className="py-2.5 px-3 rounded-xl bg-white hover:bg-[#F5E8DA] border border-[#D8C1A7] text-[#2D1D13] text-xs font-bold transition-colors"
              >
                المشروبات
              </Link>
            </div>

            <div className="pt-0.5 flex items-center justify-between text-[11px] text-[#594536]">
              <span>توصيل سريع داخل مدينة السادات</span>
              <Link
                href="/notifications"
                onClick={handleDismissReturning}
                className="font-semibold text-[#765333] hover:underline"
              >
                الإشعارات
              </Link>
            </div>
          </div>
        </aside>
      )}

      {/* 3. Registration Modal (Triggered from Checkout / Cart shortcut) */}
      {isRegisterModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="customer-register-modal-title"
          data-testid="customer-register-modal"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeRegisterModal();
          }}
        >
          <div className="relative w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl bg-[#FAF6F0] border border-[#D8C1A7] p-6 sm:p-7 shadow-2xl text-right">
            <button
              type="button"
              onClick={closeRegisterModal}
              aria-label="إغلاق نافذة التسجيل"
              className="absolute top-4 left-4 w-9 h-9 rounded-xl flex items-center justify-center text-[#594536] hover:bg-[#F5E8DA] transition-colors cursor-pointer"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>

            <div className="mb-5 pl-8 space-y-1">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F5E8DA] border border-[#D8C1A7] text-[#765333] text-[11px] font-bold">
                خصم 15% ليك!
              </span>
              <h2
                id="customer-register-modal-title"
                className="text-xl font-extrabold text-[#2D1D13]"
              >
                سجّل واستفيد بالخصم 🎁
              </h2>
              <p className="text-xs sm:text-sm text-[#594536]">
                ثلاث بيانات بسيطة فقط، ويصلك كود خصم 15% صالح لمدة 30 يوماً.
              </p>
            </div>

            <RegistrationForm
              source={registerSource}
              onSuccessClose={closeRegisterModal}
              compact
            />
          </div>
        </div>
      )}
    </>
  );
}
