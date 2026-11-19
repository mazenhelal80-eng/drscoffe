import Link from "next/link";
import Image from "next/image";

export default function WholesaleCta() {
  const wholesalePillars = [
    {
      num: "01",
      title: "ثبات بروفايل التحميص",
      desc: "نلتزم بمنحنيات تحميص حرارية دقيقة ومراقبة، لكي يظل طعم كوب الإسبريسو أو التركي ثابتاً وموثوقاً في كل طلبية.",
    },
    {
      num: "02",
      title: "توليفات خاصة وتجربة عينات",
      desc: "نساعدك على اختيار أو تصميم خلطة حصرية (Signature Blend) تلائم ذائقة رواد كافيهك وتتوافق مع مكائن الإسبريسو لديك.",
    },
    {
      num: "03",
      title: "مرونة التوريد داخل السادات",
      desc: "موقعنا في تروفال مول يمنحنا سرعة التوريد المباشر، مما يجنبك مخاطر تكدس المخزون أو تأخر الشحنات الخارجية.",
    },
  ];

  return (
    <section
      id="wholesale-cta"
      aria-labelledby="wholesale-cta-title"
      className="py-16 md:py-24 bg-bg-primary"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
        
        {/* Intro Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center mb-12">
          
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-primary/10 border border-brand-primary/20 text-brand-primary text-xs font-semibold tracking-wide mb-3">
              <span>توريد الكافيهات والمطاعم</span>
              <span className="opacity-40" aria-hidden="true">|</span>
              <span className="font-editorial text-xs">B2B Wholesale</span>
            </div>

            <h2
              id="wholesale-cta-title"
              className="text-2xl sm:text-3xl md:text-4xl font-bold text-palette-dark-espresso tracking-tight mb-4"
            >
              ثبات الجودة وسرعة التوريد هما أساس نجاح الباريستا
            </h2>

            <p className="text-sm sm:text-base text-palette-roasted-brown leading-relaxed mb-4">
              ندرك في <strong className="text-palette-dark-espresso font-semibold">DR&apos;s Coffee</strong> أن أصحاب الكافيهات والمطاعم يحتاجون أكثر من مجرد مورد بن؛ بل شريك يفهم معايير الاستخلاص، ويدرك أثر اختلاف درجات التحميص على الكريما والمذاق، ويضمن استلام كميات طازجة دورياً دون انقطاع.
            </p>

            <p className="text-xs sm:text-sm text-palette-roasted-brown leading-relaxed mb-8">
              نقدم حلولاً مرنة تتناسب مع حجم نشاطك، سواء كنت كافيه ناشئاً يبحث عن خلطة توقيع تميزه، أو منشأة كبيرة تطلب كميات شهرية منتظمة داخل مدينة السادات.
            </p>

            {/* CTA Button to /wholesale */}
            <Link
              href="/wholesale"
              prefetch={false}
              className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-palette-coffee-brown text-palette-soft-cream font-semibold text-sm shadow-warm-xs hover:bg-palette-roasted-brown hover:shadow-warm-sm transition-all duration-200"
            >
              <span>استكشف خدمات وحلول الجملة</span>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
            </Link>
          </div>

          <div className="lg:col-span-5">
            <div className="relative rounded-2xl overflow-hidden bg-surface-raised border border-border-default shadow-warm-md">
              <div className="relative aspect-[4/3] bg-palette-warm-beige/30">
                <Image
                  src="/images/wholesale-b2b.jpg"
                  alt="توريد أكياس حبوب القهوة بالجملة من DR's Coffee"
                  fill
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>

        </div>

        {/* 3 Wholesale Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-border-subtle">
          {wholesalePillars.map((item, idx) => (
            <div
              key={idx}
              className="p-6 rounded-2xl bg-surface-raised border border-border-subtle shadow-warm-xs flex flex-col justify-between"
            >
              <div>
                <span className="font-editorial text-2xl font-bold text-palette-latte block mb-2" dir="ltr">
                  {item.num}
                </span>
                <h3 className="text-base font-bold text-palette-dark-espresso mb-2">
                  {item.title}
                </h3>
                <p className="text-xs text-palette-roasted-brown leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
