import Link from "next/link";

export default function DeliveryCta() {
  const steps = [
    {
      num: "١",
      title: "اختر نوع البن والوزن",
      desc: "تصفح الكتالوج واختر من بين توليفات DR's أو البن أحادي المصدر (كولومبي، برازيلي، إثيوبي)، وحدد الوزن (150g أو 250g أو 500g أو 1kg).",
    },
    {
      num: "٢",
      title: "حدد درجة الطحن",
      desc: "أخبرنا بطريقة تحضيرك المفضلة؛ سواء كنت تريد حبوباً كاملة بدون طحن، أو طحناً طازجاً مخصصاً للإسبريسو أو الفلتر أو التركي.",
    },
    {
      num: "٣",
      title: "توصيل طازج ومحكم",
      desc: "تُجهز القهوة وتُغلف في أكياس محكمة تحمي الحبوب من الرطوبة والأكسدة، وتصل مباشرة إلى باب بيتك داخل مدينة السادات.",
    },
  ];

  return (
    <section
      id="delivery-cta"
      aria-labelledby="delivery-cta-title"
      className="py-16 md:py-24 bg-bg-secondary/60 border-t border-border-subtle"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
        
        {/* Section Heading */}
        <div className="text-center max-w-2xl mx-auto mb-12 md:mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-primary/10 border border-brand-primary/20 text-brand-primary text-xs font-semibold tracking-wide mb-3">
            <span>التوصيل المنزلي السريع</span>
            <span className="opacity-40" aria-hidden="true">|</span>
            <span className="font-editorial text-xs">Sadat City Delivery</span>
          </div>

          <h2
            id="delivery-cta-title"
            className="text-2xl sm:text-3xl md:text-4xl font-bold text-palette-dark-espresso tracking-tight mb-4"
          >
            قهوتك المفضلة طازجة لحد باب بيتك في السادات
          </h2>

          <p className="text-sm sm:text-base text-palette-roasted-brown leading-relaxed">
            خطوات بسيطة تضمن وصول قهوتك بالتحميص والطحن الطازج المفضل لديك، مع تغليف ثلاثي الطبقات يحفظ كامل الزيوت العطرية.
          </p>
        </div>

        {/* 3 Delivery Steps */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {steps.map((step, idx) => (
            <div
              key={idx}
              className="p-6 rounded-2xl bg-surface-raised border border-border-subtle shadow-warm-xs flex flex-col justify-between relative overflow-hidden"
            >
              <div>
                <span className="w-9 h-9 rounded-full bg-palette-coffee-brown text-palette-soft-cream font-bold text-sm flex items-center justify-center mb-4">
                  {step.num}
                </span>
                <h3 className="text-base font-bold text-palette-dark-espresso mb-2">
                  {step.title}
                </h3>
                <p className="text-xs text-palette-roasted-brown leading-relaxed">
                  {step.desc}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Packaging Assurance Card */}
        <div className="max-w-3xl mx-auto p-6 sm:p-8 rounded-2xl bg-surface-raised border border-border-default shadow-warm-xs flex flex-col sm:flex-row items-center gap-5 sm:gap-6 mb-12">
          <div className="w-14 h-14 rounded-2xl bg-palette-warm-beige/70 text-palette-coffee-brown flex items-center justify-center shrink-0">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
          </div>
          <div className="text-center sm:text-right">
            <h4 className="text-base font-bold text-palette-dark-espresso mb-1">
              تغليف احترافي بصمام حماية أحادي الاتجاه (One-Way Valve)
            </h4>
            <p className="text-xs text-palette-roasted-brown leading-relaxed">
              تُعبأ حبوب القهوة في أكياس ثلاثية الطبقات لحمايتها من الضوء والرطوبة، مع صمام تنفيس غازات التحميص الطبيعية لمنع دخول الهواء، لتصلك القهوة بطزاجة فنجان المحمصة.
            </p>
          </div>
        </div>

        {/* Action Buttons Row */}
        <div className="text-center flex flex-col sm:flex-row items-center justify-center gap-4 mb-4">
          <a
            href="https://wa.me/201038314642"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-palette-coffee-brown text-palette-soft-cream font-semibold text-sm shadow-warm-xs hover:bg-palette-roasted-brown hover:shadow-warm-sm transition-all duration-200"
          >
            <span>اطلب توصيل فوري عبر واتساب</span>
            <span aria-hidden="true" className="text-base">🛵</span>
          </a>

          <Link
            href="/shop"
            prefetch={false}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-surface-raised hover:bg-white text-palette-dark-espresso border border-border-default hover:border-palette-coffee-brown font-semibold text-sm transition-all duration-200"
          >
            <span>تصفح أصناف الكتالوج أولاً</span>
          </Link>
        </div>

        <div className="text-center">
          <Link
            href="/delivery"
            prefetch={false}
            className="text-xs font-semibold text-palette-coffee-brown hover:underline inline-flex items-center gap-1"
          >
            <span>تعرف على تفاصيل وشروط التوصيل والدفع نقداً عند الاستلام</span>
            <span aria-hidden="true">←</span>
          </Link>
        </div>

      </div>
    </section>
  );
}
