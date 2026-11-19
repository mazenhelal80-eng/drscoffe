import Image from "next/image";
import Link from "next/link";

export default function BrandStory() {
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
    <section
      id="brand-story"
      aria-labelledby="brand-story-title"
      className="py-16 md:py-24 bg-bg-primary relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
        
        {/* Story Intro & Quote */}
        <div className="max-w-3xl mx-auto text-center mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-primary/10 border border-brand-primary/20 text-brand-primary text-xs font-semibold tracking-wide mb-3">
            <span>حكايتنا في مدينة السادات</span>
            <span className="opacity-40" aria-hidden="true">|</span>
            <span className="font-editorial text-xs">Our Heritage</span>
          </div>

          <h2
            id="brand-story-title"
            className="text-2xl sm:text-3xl md:text-4xl font-bold text-palette-dark-espresso tracking-tight mb-6"
          >
            القهوة الحقيقية لها عنوان ورائحة لا تخطئها الحواس
          </h2>

          <p className="text-base sm:text-lg text-palette-roasted-brown leading-relaxed mb-8">
            انطلقت فكرة <strong className="text-palette-dark-espresso font-semibold">DR&apos;s Coffee</strong> في مول تروفال بمدينة السادات من رغبة واضحة: تقديم تجربة قهوة تليق بذائقة محبي البن الأصيل. نعتني بكل تفصيلة؛ بدءاً من منشأ حبة البن، مروراً بدرجة التحميص التي تبرز إيحاءاتها الطبيعية، وصولاً إلى طحنها الطازج بالنعومة المناسبة لكل أداة تحضير.
          </p>

          {/* Statement Quote Card */}
          <div className="p-6 sm:p-8 rounded-2xl bg-surface-raised border border-border-default shadow-warm-xs text-right relative">
            <span className="absolute -top-4 right-6 text-4xl text-palette-sand select-none font-serif leading-none">“</span>
            <blockquote className="text-base sm:text-lg font-medium text-palette-dark-espresso leading-relaxed mb-3">
              قهوة في السادات يعني DR&apos;s Coffee — ليست مجرد جملة نرددها، بل التزام يومي بطزاجة الحبة ونقاء الطعم في كل رشفة.
            </blockquote>
            <cite className="not-italic text-xs text-palette-latte font-medium block">
              فريق DR&apos;s Coffee — تروفال مول، مدينة السادات
            </cite>
          </div>
        </div>

        {/* Visual Craft Grid (Roasting & Cupping) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 mb-16">
          {/* Card 1 */}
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

          {/* Card 2 */}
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

        {/* 4 Brand Pillars / Values */}
        <div>
          <div className="text-center max-w-xl mx-auto mb-10">
            <span className="text-xs font-semibold text-palette-coffee-brown block mb-1">
              مبادئنا الراسخة
            </span>
            <h3 className="text-xl sm:text-2xl font-bold text-palette-dark-espresso">
              قيم تصنع فارق الكوب في DR&apos;s Coffee
            </h3>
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
                  <h4 className="text-base font-bold text-palette-dark-espresso mb-2">
                    {val.title}
                  </h4>
                  <p className="text-xs text-palette-roasted-brown leading-relaxed">
                    {val.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Action Link to /about */}
          <div className="mt-12 text-center">
            <Link
              href="/about"
              prefetch={false}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-surface-raised hover:bg-white text-palette-dark-espresso border border-border-default hover:border-palette-coffee-brown font-bold text-xs sm:text-sm shadow-warm-xs hover:shadow-warm-sm transition-all duration-200"
            >
              <span>اكتشف المزيد عن حكايتنا وفلسفة الجودة</span>
              <span aria-hidden="true">⭢</span>
            </Link>
          </div>
        </div>

      </div>
    </section>
  );
}
