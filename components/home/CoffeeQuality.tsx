import Image from "next/image";

export default function CoffeeQuality() {
  const qualityFeatures = [
    {
      title: "اختيار البن بعناية",
      desc: "ننتقي حبوب القهوة من مصادر معتمدة حول العالم مع مراعاة درجة النضج وحجم الحبة، لنضمن أساساً نقياً غنياً بالنكهات الطبيعية.",
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 3c-2.5 3-4 6-4 9s1.5 6 4 9" />
          <path d="M12 3c2.5 3 4 6 4 9s-1.5 6-4 9" />
          <line x1="3" y1="12" x2="21" y2="12" />
        </svg>
      ),
    },
    {
      title: "الاهتمام بالتفاصيل",
      desc: "نضبط درجات الحرارة وبروفايل التحميص بدقة متناهية، ونوفر الطحن الطازج المخصص لكل طريقة تحضير من الإسبريسو حتى القهوة التركية.",
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
        </svg>
      ),
    },
    {
      title: "تجربة قهوة تستمتع بها",
      desc: "فنجان قهوة متكامل بقوام غني وكريما مخملية ورائحة نفاذة، يمنحك لحظة هدوء حقيقية تبدأ من أول رشفة وحتى آخر قطرة.",
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
          <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
          <line x1="6" y1="1" x2="6" y2="4" />
          <line x1="10" y1="1" x2="10" y2="4" />
          <line x1="14" y1="1" x2="14" y2="4" />
        </svg>
      ),
    },
  ];

  return (
    <section
      id="coffee-quality"
      aria-labelledby="coffee-quality-title"
      className="py-16 md:py-24 bg-bg-secondary/50 border-y border-border-subtle overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          
          {/* Right Column (Arabic content, 7 cols) */}
          <div className="lg:col-span-7">
            <span className="font-editorial text-sm font-semibold tracking-wide text-palette-coffee-brown block mb-2" dir="ltr">
              The Art of Coffee
            </span>
            
            <h2
              id="coffee-quality-title"
              className="text-2xl sm:text-3xl md:text-4xl font-bold text-palette-dark-espresso tracking-tight mb-4"
            >
              معايير الجودة وصناعة الفنجان المثالي
            </h2>
            
            <p className="text-sm sm:text-base text-palette-roasted-brown leading-relaxed mb-8">
              في <strong className="text-palette-dark-espresso font-semibold">DR&apos;s Coffee</strong>، نعتني بكل مرحلة تمر بها القهوة منتقاة من أجود المحاصيل وصولاً إلى فنجانك، لنقدم لك مذاقاً متوازناً يجمع بين الأصالة وثبات النكهة.
            </p>

            {/* 3 Quality Pillars */}
            <div className="space-y-6">
              {qualityFeatures.map((item, idx) => (
                <div key={idx} className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-xl bg-surface-raised border border-border-subtle shadow-warm-xs text-palette-coffee-brown flex items-center justify-center shrink-0 mt-0.5">
                    {item.icon}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-palette-dark-espresso mb-1">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-palette-roasted-brown leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Left Column (Visual media, 5 cols) */}
          <div className="lg:col-span-5">
            <div className="relative rounded-2xl overflow-hidden bg-surface-raised border border-border-default shadow-warm-md p-2">
              <div className="relative aspect-[4/5] rounded-xl overflow-hidden bg-palette-warm-beige/30">
                <Image
                  src="/images/products/mano-coffee.jpg"
                  alt="فنجان قهوة DR's Coffee مع رغوة غنية وإضاءة دافئة"
                  fill
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover"
                />
              </div>
              <div className="p-4 text-center">
                <span className="text-xs font-semibold text-palette-coffee-brown block">
                  طحن طازج مخصص لكل أداة تحضير
                </span>
                <span className="text-[11px] text-palette-latte font-editorial block mt-0.5" dir="ltr">
                  Fresh Roast &bull; Custom Grind &bull; Specialty Grade
                </span>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
