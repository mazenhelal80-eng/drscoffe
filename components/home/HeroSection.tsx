"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { BRAND_INFO } from "@/lib/constants/navigation";

const DESKTOP_VIDEO_SRC = "/brand/hero-desktop-16x9.mp4";
const MOBILE_VIDEO_SRC = "/brand/hero-mobile-9x16.mp4";

export default function HeroSection() {
  const [viewportMode, setViewportMode] = useState<"desktop" | "mobile" | null>(
    null
  );
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const [videoReady, setVideoReady] = useState<boolean>(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    // Always open the home page at the Hero section (top of page)
    if (typeof window !== "undefined") {
      if ("scrollRestoration" in window.history) {
        window.history.scrollRestoration = "manual";
      }
      if (!window.location.hash || window.location.hash === "#hero") {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
      }
    }

    const desktopMq = window.matchMedia("(min-width: 768px)");
    const motionMq = window.matchMedia("(prefers-reduced-motion: reduce)");

    const syncState = () => {
      setViewportMode(desktopMq.matches ? "desktop" : "mobile");
      setReducedMotion(motionMq.matches);
    };

    syncState();
    desktopMq.addEventListener("change", syncState);
    motionMq.addEventListener("change", syncState);

    return () => {
      desktopMq.removeEventListener("change", syncState);
      motionMq.removeEventListener("change", syncState);
    };
  }, []);

  const activeVideoSrc =
    viewportMode === "desktop"
      ? DESKTOP_VIDEO_SRC
      : viewportMode === "mobile"
      ? MOBILE_VIDEO_SRC
      : null;

  // Start playback immediately once mounted without redundant reload
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeVideoSrc || reducedMotion) return;
    if (video.readyState >= 2) {
      setVideoReady(true);
    }
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        // Ignore autoplay promise rejection if browser defers until visibility
      });
    }
  }, [activeVideoSrc, reducedMotion]);

  return (
    <section
      id="hero"
      aria-labelledby="hero-title-desktop hero-title-mobile"
      className="relative w-full overflow-hidden bg-[#2D1D13] text-[#FAF6F0] min-h-[calc(100svh-3.5rem)] md:min-h-[clamp(620px,86vh,860px)] flex flex-col"
    >
      {/* 1. Background Cinematic Video Layer (Downloads ONLY the active breakpoint video) */}
      <div className="absolute inset-0 z-0 overflow-hidden bg-[#2D1D13]" aria-hidden="true">
        {/* Instant Warm Poster Layer (prevents any black flash before video frames decode) */}
        <Image
          src="/brand/logo-animated-poster.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center md:object-[62%_65%] opacity-35 select-none pointer-events-none"
        />

        {activeVideoSrc && !reducedMotion ? (
          <video
            ref={videoRef}
            key={activeVideoSrc}
            src={activeVideoSrc}
            poster="/brand/logo-animated-poster.png"
            className={`relative z-[1] w-full h-full object-cover object-center md:object-[62%_65%] scale-[1.01] transition-opacity duration-500 ${
              videoReady ? "opacity-100" : "opacity-0"
            }`}
            autoPlay
            muted
            loop
            playsInline
            disablePictureInPicture
            preload="auto"
            onLoadedData={() => setVideoReady(true)}
            onCanPlay={() => setVideoReady(true)}
            aria-hidden="true"
          />
        ) : (
          /* Reduced-Motion & Pre-Hydration Ambient Fallback */
          <div className="relative z-[1] w-full h-full bg-gradient-to-br from-[#2D1D13]/85 via-[#3A2417]/80 to-[#1D120B]/90 flex items-center justify-center md:justify-start md:pr-[12%]">
            <Image
              src="/brand/logo-light.png"
              alt=""
              width={260}
              height={260}
              priority
              className="opacity-25 w-48 md:w-64 h-auto object-contain select-none"
            />
          </div>
        )}
      </div>

      {/* 2. Adaptive Directional Cinematic Overlays */}
      {/* Desktop Overlay: Protects LEFT text column while keeping RIGHT cup & logo unobstructed */}
      <div
        aria-hidden="true"
        className="hidden md:block absolute inset-0 z-10 pointer-events-none"
        style={{
          background:
            "linear-gradient(90deg, rgba(22,13,8,0.90) 0%, rgba(45,29,19,0.74) 32%, rgba(45,29,19,0.28) 52%, rgba(45,29,19,0.05) 74%, rgba(22,13,8,0.16) 100%)",
        }}
      />
      {/* Desktop Top & Bottom Edge Feathering for seamless header & section transition */}
      <div
        aria-hidden="true"
        className="hidden md:block absolute inset-x-0 top-0 h-20 z-10 pointer-events-none bg-gradient-to-b from-[#2D1D13]/60 to-transparent"
      />
      <div
        aria-hidden="true"
        className="hidden md:block absolute inset-x-0 bottom-0 h-24 z-10 pointer-events-none bg-gradient-to-t from-[#2D1D13]/75 via-[#2D1D13]/25 to-transparent"
      />

      {/* Mobile Overlays: Top vignette for headline + Bottom vignette for CTAs; center 40%–78% left crystal clear for cup & logo */}
      <div
        aria-hidden="true"
        className="md:hidden absolute inset-x-0 top-0 h-[44%] z-10 pointer-events-none"
        style={{
          background:
            "linear-gradient(180deg, rgba(20,12,7,0.92) 0%, rgba(45,29,19,0.68) 52%, rgba(45,29,19,0) 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="md:hidden absolute inset-x-0 bottom-0 h-[34%] z-10 pointer-events-none"
        style={{
          background:
            "linear-gradient(0deg, rgba(20,12,7,0.95) 0%, rgba(45,29,19,0.75) 54%, rgba(45,29,19,0) 100%)",
        }}
      />

      {/* 3. DESKTOP ART-DIRECTED COMPOSITION (≥ 768px)
          In RTL, justify-end places the editorial block cleanly into the LEFT negative space,
          leaving the steaming DOCTOR'S COFFEE cup on the RIGHT completely unobstructed. */}
      <div className="hidden md:flex relative z-20 flex-1 w-full max-w-7xl mx-auto px-6 lg:px-10 xl:px-12 py-12 lg:py-16 items-center justify-end">
        <div className="w-full max-w-[450px] lg:max-w-[510px] text-right space-y-6">
          {/* Editorial Eyebrow */}
          <div className="inline-flex items-center gap-3 text-[#D8C1A7]">
            <span className="w-8 h-px bg-[#B99A79]" aria-hidden="true" />
            <span className="font-editorial text-xs lg:text-sm uppercase tracking-[0.22em] font-semibold" dir="ltr">
              Specialty Roastery • Sadat City
            </span>
          </div>

          {/* Expressive Arabic Sales Hook */}
          <h1
            id="hero-title-desktop"
            className="hero-text-shadow font-arabic font-bold text-[#FAF6F0] leading-[1.2] tracking-normal"
            style={{ fontSize: "clamp(2.35rem, 3.8vw, 3.55rem)" }}
          >
            مش مجرد قهوة...
            <span className="block mt-1.5 text-[#D8C1A7]">
              دي لحظتك المفضلة
            </span>
          </h1>

          {/* Short Supporting Copy */}
          <p
            className="hero-text-shadow-sm font-arabic text-[#F5E8DA]/90 leading-[1.8] max-w-[36ch]"
            style={{ fontSize: "clamp(0.95rem, 1.12vw, 1.08rem)" }}
          >
            تحميص طازج على أصوله وطحن مخصص لذوقك — من تروفال مول لباب بيتك في مدينة السادات.
          </p>

          {/* Primary & Secondary CTAs */}
          <div className="flex flex-wrap items-center gap-3.5 pt-1">
            <Link
              href="/shop"
              prefetch={false}
              data-testid="hero-primary-cta"
              className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#A87545] hover:bg-[#765333] active:scale-[0.98] text-[#FAF6F0] font-bold text-sm lg:text-base shadow-[0_10px_28px_rgba(15,8,4,0.45)] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8C1A7]"
            >
              <span>استكشف المنيو الآن</span>
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
            </Link>

            <Link
              href="/drinks"
              data-testid="hero-secondary-cta"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl border border-[#D8C1A7]/70 hover:border-[#FAF6F0] bg-[#2D1D13]/35 hover:bg-[#FAF6F0] text-[#FAF6F0] hover:text-[#2D1D13] font-semibold text-sm lg:text-base transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8C1A7]"
            >
              <span>قائمة المشروبات</span>
            </Link>
          </div>

          {/* Subtle Editorial Trust & Quick Links Footer */}
          <div className="pt-5 border-t border-[#B99A79]/30 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#D8C1A7]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#A87545]" aria-hidden="true" />
              <span>تروفال مول — مدينة السادات</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#A87545]" aria-hidden="true" />
              <span>عبوات تبدأ من 125 جرام</span>
            </span>
            <a
              href={BRAND_INFO.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[#FAF6F0] hover:text-[#D8C1A7] underline underline-offset-4 transition-colors"
            >
              <span>تواصل واتساب</span>
            </a>
          </div>
        </div>
      </div>

      {/* 4. MOBILE ART-DIRECTED COMPOSITION (< 768px — 9:16 Portrait Video)
          Headline floats cleanly in the dark bokeh zone ABOVE the cup;
          CTAs anchor cleanly BELOW the cup so the cup & DOCTOR'S COFFEE logo stay unobstructed. */}
      <div className="flex md:hidden relative z-20 flex-1 flex-col justify-between min-h-[calc(100svh-3.5rem)] px-5 pt-7 pb-6 text-center">
        {/* Top Safe Zone: Eyebrow + Headline + Concise Subcopy */}
        <div className="space-y-2.5 max-w-[340px] mx-auto">
          <p
            className="font-editorial text-[11px] uppercase tracking-[0.22em] text-[#D8C1A7] font-semibold"
            dir="ltr"
          >
            Specialty Roastery • Sadat City
          </p>

          <h1
            id="hero-title-mobile"
            className="hero-text-shadow font-arabic font-bold text-[#FAF6F0] leading-[1.24]"
            style={{ fontSize: "clamp(1.75rem, 7vw, 2.3rem)" }}
          >
            مش مجرد قهوة...
            <span className="block mt-1 text-[#D8C1A7]">
              دي لحظتك المفضلة
            </span>
          </h1>

          <p className="hero-text-shadow-sm font-arabic text-xs sm:text-sm text-[#F5E8DA]/90 leading-[1.7] max-w-[30ch] mx-auto">
            تحميص طازج وطحن مخصص لذوقك — من تروفال مول لباب بيتك.
          </p>
        </div>

        {/* Middle Safe Window — Intentionally open for espresso pour, steam, cup & logo */}
        <div className="flex-1 min-h-[210px]" aria-hidden="true" />

        {/* Bottom Action Dock: Tactile CTAs below the cup */}
        <div className="w-full max-w-[340px] mx-auto space-y-2.5">
          <Link
            href="/shop"
            prefetch={false}
            data-testid="hero-mobile-primary-cta"
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#A87545] hover:bg-[#765333] active:scale-[0.98] text-[#FAF6F0] font-bold text-sm shadow-[0_8px_24px_rgba(0,0,0,0.45)] transition-all"
          >
            <span>استكشف المنيو الآن</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </Link>

          <div className="grid grid-cols-2 gap-2">
            <a
              href="#featured-products"
              className="min-h-[42px] inline-flex items-center justify-center px-3 py-2 rounded-xl border border-[#D8C1A7]/70 bg-[#2D1D13]/55 text-[#FAF6F0] text-xs font-semibold transition-colors hover:bg-[#FAF6F0] hover:text-[#2D1D13]"
            >
              الأصناف المميزة
            </a>
            <Link
              href="/drinks"
              className="min-h-[42px] inline-flex items-center justify-center px-3 py-2 rounded-xl border border-[#D8C1A7]/70 bg-[#2D1D13]/55 text-[#FAF6F0] text-xs font-semibold transition-colors hover:bg-[#FAF6F0] hover:text-[#2D1D13]"
            >
              قائمة المشروبات
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
