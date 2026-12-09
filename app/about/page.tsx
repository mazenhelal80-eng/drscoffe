import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { BRAND_INFO } from "@/lib/constants/navigation";
import { ContinueExploring } from "@/components/shared/ContinueExploring";

export const metadata: Metadata = {
  title: "عن محمصة Doctor's Coffee — تروفال مول، مدينة السادات",
  description:
    "تعرف على حكاية Doctor's Coffee (دكتورز كوفي) في تروفال مول بمدينة السادات. رحلة شغف بالبن النقي، وضبط بروفايلات التحميص الحرفي لتقديم أفضل فنجان قهوة.",
  alternates: {
    canonical: "/about",
  },
  openGraph: {
    title: "عن محمصة Doctor's Coffee — مدينة السادات",
    description: "محمصة وحبوب بن مختصة في تروفال مول بمدينة السادات.",
    url: "/about",
    locale: "ar_EG",
    type: "website",
  },
};

export default function AboutPage() {
  const brandValues = [
    {
      title: "جودة بلا مساومة",
      desc: "نختار حبوب أرابيكا نقية وخامات طازجة، ونرفض تماماً خلط الحبوب منخفضة الجودة أو الحبوب القديمة فاقدة النكهة.",
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      ),
    },
    {
      title: "حرفية التحميص",
      desc: "التحميص عندنا علم وفن؛ نحرص على ضبط درجات الحرارة لتعزيز الإيحاءات المميزة لكل سلالة بن دون أي مرارة محترقة.",
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" />
        </svg>
      ),
    },
    {
      title: "الانتماء لمجتمع السادات",
      desc: "فخورون بكوننا جزءاً من نسيج مدينة السادات في تروفال مول، ونسعى دوماً لأن نكون الوجهة الأولى لكل باحث عن قهوة استثنائية.",
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 00-3-3.87" />
          <path d="M16 3.13a4 4 0 010 7.75" />
        </svg>
      ),
    },
    {
      title: "طزاجة في الموعد",
      desc: "حبوبنا تُعبأ في أكياس ذات صمام تفريغ هواء أحادي الاتجاه لحفظ الزيوت العطرية، ليبقى فنجانك في بيتك بنفس روعة فنجان الكافيه.",
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-bg-primary">
      {/* 1. Page Header & Breadcrumbs */}
      <div className="bg-surface-raised border-b border-border-default/80 py-8 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
          <nav aria-label="مسار التنقل" className="mb-4 text-xs sm:text-sm text-palette-latte">
            <ol className="flex items-center gap-2">
              <li>
                <Link href="/" className="hover:text-palette-dark-espresso transition-colors">
                  الرئيسية
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="font-semibold text-palette-dark-espresso" aria-current="page">
                من نحن
              </li>
            </ol>
          </nav>

          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-primary/10 border border-brand-primary/20 text-brand-primary text-xs font-semibold tracking-wide mb-3">
              <span>حكايتنا في مدينة السادات</span>
              <span className="opacity-40" aria-hidden="true">|</span>
              <span className="font-editorial text-xs">Our Heritage</span>
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-palette-dark-espresso tracking-tight mb-4">
              القهوة الحقيقية لها عنوان ورائحة لا تخطئها الحواس
            </h1>
            <p className="text-base sm:text-lg text-palette-roasted-brown leading-relaxed">
              انطلقت رحلة <strong className="text-palette-dark-espresso font-semibold">DR&apos;s Coffee</strong> من تروفال مول في قلب مدينة السادات لتكون ملتقى عشاق المذاق الأصيل ومعياراً للتحميص الاحترافي.
            </p>
          </div>
        </div>
      </div>

      {/* 2. Story Narrative & Quote */}
      <section className="py-12 sm:py-16 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 items-center mb-16">
            <div className="md:col-span-7 space-y-4 text-sm sm:text-base text-palette-roasted-brown leading-relaxed">
              <h2 className="text-2xl sm:text-3xl font-black text-palette-dark-espresso mb-4">
                شغف بالحبة من المنشأ حتى الفنجان
              </h2>
              <p>
                في DR&apos;s Coffee، لا نتعامل مع القهوة كسلعة سريعة؛ بل كطقس يومي يستحق العناية والدقة. ننتقي حبوب البن من أرقى مزارع البرازيل وكولومبيا وإثيوبيا، ونتابع كل مرحلة بحرص شديد لضمان نقاء الحبة وخلوها من العيوب.
              </p>
              <p>
                سواء كنت تفضل مذاق القهوة التركي المتوازنة، أو تبحث عن كافيين عالٍ وقوام كريمي ثقيل، أو تعشق استخلاص الإسبريسو بنكهات الفواكه والمكسرات، فإن كل توليفة نصنعها تحمل بصمة خاصة مدروسة لتلائم أذواق روادنا.
              </p>
            </div>

            <div className="md:col-span-5">
              <div className="p-6 sm:p-8 rounded-2xl bg-surface-raised border border-border-default shadow-warm-xs relative text-right">
                <span className="text-4xl text-palette-sand select-none font-serif leading-none block mb-2">“</span>
                <blockquote className="text-base sm:text-lg font-bold text-palette-dark-espresso leading-relaxed mb-4">
                  قهوة في السادات يعني DR&apos;s Coffee — ليست مجرد جملة نرددها، بل التزام يومي بطزاجة الحبة ونقاء الطعم في كل رشفة.
                </blockquote>
                <div className="pt-3 border-t border-border-subtle flex items-center justify-between text-xs text-palette-latte font-medium">
                  <span>فريق DR&apos;s Coffee</span>
                  <span>مول تروفال، مدينة السادات</span>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Dual Craft Visuals (Roasting & Cupping) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 mb-16">
            <div className="rounded-2xl overflow-hidden bg-surface-raised border border-border-subtle shadow-warm-xs">
              <div className="relative aspect-[16/10] bg-palette-warm-beige/30">
                <Image
                  src="/images/roasting-craft.jpg"
                  alt="التحميص الحرفي لحبوب البن في DR's Coffee"
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <div className="p-6">
                <span className="text-xs font-semibold text-palette-coffee-brown block mb-1">
                  فلسفة التحميص الحرفي
                </span>
                <h3 className="text-lg font-bold text-palette-dark-espresso mb-2">
                  التحميص المتوازن يحفظ روح الحبة
                </h3>
                <p className="text-xs sm:text-sm text-palette-roasted-brown leading-relaxed">
                  نبتعد عن التحميص المفرط الذي يحرق الزيوت العطرية، ونعتمد بروفايلات حرارية مدروسة تبرز حلاوة الكراميل الطبيعية في الحبوب البرازيلية وعطرية السلالات الإفريقية.
                </p>
              </div>
            </div>

            <div className="rounded-2xl overflow-hidden bg-surface-raised border border-border-subtle shadow-warm-xs">
              <div className="relative aspect-[16/10] bg-palette-warm-beige/30">
                <Image
                  src="/images/coffee-cupping-craft.jpg"
                  alt="جلسة تذوق واختيار البن المختص في DR's Coffee"
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <div className="p-6">
                <span className="text-xs font-semibold text-palette-coffee-brown block mb-1">
                  معايير الفرز والتذوق (Cupping)
                </span>
                <h3 className="text-lg font-bold text-palette-dark-espresso mb-2">
                  اختبار الجودة كوباً بكوب
                </h3>
                <p className="text-xs sm:text-sm text-palette-roasted-brown leading-relaxed">
                  قبل اعتماد أي صنف في قائمتنا، نمر بسلسلة اختبارات تذوق دقيقة لتقييم القوام، الحموضة، وثبات النكهة لضمان حصول عملائنا على أعلى مستوى من الاتزان.
                </p>
              </div>
            </div>
          </div>

          {/* 4. Brand Values / Pillars */}
          <div className="mb-16">
            <div className="text-center max-w-xl mx-auto mb-10">
              <span className="text-xs font-semibold text-palette-coffee-brown block mb-1">
                مبادئنا الراسخة
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-palette-dark-espresso">
                قيم تصنع فارق الكوب في DR&apos;s Coffee
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {brandValues.map((val, idx) => (
                <div
                  key={idx}
                  className="p-6 rounded-2xl bg-surface-raised border border-border-subtle shadow-warm-xs flex flex-col justify-between"
                >
                  <div>
                    <div className="w-12 h-12 rounded-xl bg-palette-warm-beige/60 text-palette-coffee-brown flex items-center justify-center mb-4">
                      {val.icon}
                    </div>
                    <h3 className="text-base font-bold text-palette-dark-espresso mb-2">
                      {val.title}
                    </h3>
                    <p className="text-xs text-palette-roasted-brown leading-relaxed">
                      {val.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 5. Branch Location & Hospitality Invitation */}
          <div className="p-8 sm:p-10 rounded-3xl bg-surface-raised border border-border-default shadow-warm-sm flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center md:text-right">
              <span className="text-xs font-bold text-palette-coffee-brown uppercase tracking-wider block">
                موقعنا في مدينة السادات
              </span>
              <h3 className="text-xl sm:text-2xl font-black text-palette-dark-espresso">
                نرحب بزيارتكم في مول تروفال
              </h3>
              <p className="text-xs sm:text-sm text-palette-roasted-brown max-w-md leading-relaxed">
                استمتع برائحة التحميص وتجربة فنجانك في فرعنا بمدينة السادات، أو اطلب أكياس البن المفضلة لديك طازجة ومطحونة إلى باب بيتك.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0 w-full sm:w-auto">
              <a
                href={BRAND_INFO.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-palette-coffee-brown text-palette-soft-cream font-bold text-xs sm:text-sm hover:bg-palette-dark-espresso transition-colors text-center shadow-warm-xs"
              >
                موقع الفرع على الخريطة 📍
              </a>
              <Link
                href="/shop"
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-surface-base border border-border-default hover:bg-white text-xs sm:text-sm font-bold text-palette-dark-espresso transition-colors text-center"
              >
                تصفح متجر القهوة ☕
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Contextual Navigation */}
      <ContinueExploring
        preset="about"
        title="استمر في رحلتك مع DR's Coffee"
        subtitle="اكتشف تشكيلة حبوب القهوة المعتمدة، أو تعرف على حلول التوريد بالجملة للكافيهات."
      />
    </div>
  );
}
