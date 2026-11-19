export default function ShopHeader() {
  return (
    <section
      aria-label="عنوان متجر القهوة"
      className="py-12 md:py-16 text-center border-b border-border-default/60 relative overflow-hidden"
      style={{
        background: "radial-gradient(ellipse 85% 70% at 50% 30%, #FAF4ED 0%, #F5E8DA 55%, #EBD8C6 100%)",
      }}
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        {/* Eyebrow Pill */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-primary/10 border border-brand-primary/25 text-brand-primary text-xs font-semibold tracking-wide mb-4">
          <span aria-hidden="true">☕</span>
          <span>قائمة أصناف القهوة الحصرية</span>
          <span className="opacity-40" aria-hidden="true">|</span>
          <span className="font-editorial text-xs tracking-normal">DR&apos;s Coffee Catalog</span>
        </div>

        {/* Main Title */}
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-palette-dark-espresso tracking-tight mb-4">
          قائمة أصناف حبوب وخلطات القهوة
        </h1>

        {/* Subtitle */}
        <p className="text-base sm:text-lg text-palette-roasted-brown max-w-2xl mx-auto leading-relaxed">
          اكتشف تشكيلة واسعة من حبوب القهوة الفاخرة المحمصة بعناية لتناسب كل ذوق وطريقة تحضير، مع اختيار أوزان العبوات المختلفة وطحن مخصص عند الطلب.
        </p>

        {/* Quick Highlights Row */}
        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 mt-6 pt-4 text-xs font-medium text-palette-roasted-brown/85">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true">✨</span>
            <span>١٠ أصناف معتمدة</span>
          </span>
          <span className="opacity-40" aria-hidden="true">•</span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true">⚖️</span>
            <span>٣ خيارات وزن (250g • 500g • 1kg)</span>
          </span>
          <span className="opacity-40" aria-hidden="true">•</span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true">📍</span>
            <span>تحميص طازج — مدينة السادات</span>
          </span>
        </div>
      </div>
    </section>
  );
}
