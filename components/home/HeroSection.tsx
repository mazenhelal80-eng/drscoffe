import Link from "next/link";
import Image from "next/image";

export default function HeroSection() {
  return (
    <section
      id="hero"
      aria-labelledby="hero-title"
      className="relative min-h-[calc(100svh-3.5rem)] md:min-h-[calc(100vh-4rem)] flex items-center justify-center overflow-hidden bg-[#F5E8DA] text-[#2D1D13] py-10 sm:py-14 md:py-20 px-4"
    >
      <div className="relative z-10 w-full max-w-[880px] mx-auto text-center flex flex-col items-center">
        
        {/* Eyebrow Pill */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FAF6F0]/90 border border-[#B99A79]/50 text-[#765333] text-xs md:text-sm font-semibold tracking-wide mb-4 shadow-xs select-none">
          <span aria-hidden="true">☕</span>
          <span>DR&apos;s Coffee • مدينة السادات</span>
          <span className="opacity-40" aria-hidden="true">|</span>
          <span className="font-editorial text-sm tracking-normal">Specialty Roastery</span>
        </div>

        {/* Video Stage — Seamlessly blended into clean warm cream background */}
        <div
          className="hero-video-stage mb-3 relative flex items-center justify-center"
          style={{
            WebkitMaskImage: "radial-gradient(ellipse 70% 68% at 50% 50%, black 50%, transparent 98%)",
            maskImage: "radial-gradient(ellipse 70% 68% at 50% 50%, black 50%, transparent 98%)",
          }}
        >
          {/* Animated Logo Video with multiply blend into #F5E8DA */}
          <video
            className="hero-video-element w-full h-full object-contain mix-blend-multiply block"
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            poster="/brand/logo-animated-poster.png"
            aria-label="شعار DR's Coffee المتحرك — بن الدوك"
          >
            <source src="/brand/coffee-brand-logo.mp4" type="video/mp4" />
          </video>

          {/* Static Fallback using Transparent Logo (Zero rectangular edges) */}
          <div className="hero-fallback-element hidden w-full h-full flex items-center justify-center p-4">
            <Image
              src="/brand/logo-dark.png"
              alt="شعار DR's Coffee — بن الدوك"
              width={260}
              height={260}
              priority
              className="max-h-full w-auto object-contain"
            />
          </div>
        </div>

        {/* Main Headline */}
        <h1
          id="hero-title"
          className="font-arabic text-3xl sm:text-4xl md:text-5xl lg:text-[3.25rem] font-bold text-[#2D1D13] leading-[1.25] tracking-tight mb-3 md:mb-4 max-w-[820px] mx-auto"
        >
          قهوة في السادات يعني{" "}
          <span className="text-[#765333] relative inline-block">
            DR&apos;s Coffee
          </span>
        </h1>

        {/* Supporting Sentence */}
        <p className="font-arabic text-base sm:text-lg md:text-xl text-[#594536] max-w-[54ch] mx-auto font-medium leading-relaxed mb-8">
          اختار البن اللي يناسب ذوقك، منتقى من أجود المحاصيل ومحمص بعناية فائقة لتستمتع بمذاق متوازن من أول فنجان.
        </p>

        {/* Call to Actions (CTAs) */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-4 w-full max-w-xs sm:max-w-none mx-auto">
          {/* Primary CTA */}
          <Link
            href="/shop"
            prefetch={false}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-xl bg-[#765333] text-[#FAF6F0] font-bold text-base shadow-[0_4px_16px_rgba(118,83,51,0.25)] hover:bg-[#594536] hover:shadow-[0_8px_24px_rgba(89,69,54,0.35)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
          >
            <span>اكتشف البن</span>
            {/* RTL Arrow pointing left (forward in Arabic) */}
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </Link>

          {/* Secondary CTA */}
          <a
            href="https://wa.me/201038314642"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#FAF6F0] text-[#2D1D13] border-2 border-[#765333] hover:bg-[#765333] hover:text-[#FAF6F0] font-bold text-base shadow-xs hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
          >
            <span>اطلب لحد باب البيت</span>
            <span aria-hidden="true" className="text-lg">🛵</span>
          </a>
        </div>

        {/* Brand Trust Indicators */}
        <div
          className="flex flex-wrap items-center justify-center gap-3 sm:gap-5 mt-9 sm:mt-11 pt-6 sm:pt-7 border-t border-[#B99A79]/35 w-full"
          aria-label="مميزات المتجر والتحميص"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#FAF6F0]/80 border border-[#D8C1A7] text-xs sm:text-sm text-[#594536] font-semibold">
            <span aria-hidden="true">✨</span>
            <span>حبوب أرابيكا نقية وتوليفات معتمدة</span>
          </div>
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#FAF6F0]/80 border border-[#D8C1A7] text-xs sm:text-sm text-[#594536] font-semibold">
            <span aria-hidden="true">🔥</span>
            <span>طحن مخصص طازج لكل طريقة تحضير</span>
          </div>
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#FAF6F0]/80 border border-[#D8C1A7] text-xs sm:text-sm text-[#594536] font-semibold">
            <span aria-hidden="true">📍</span>
            <span>ترافال مول — مدينة السادات</span>
          </div>
        </div>
      </div>
    </section>
  );
}
