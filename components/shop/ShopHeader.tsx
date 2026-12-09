export default function ShopHeader() {
  return (
    <section
      aria-label="عنوان متجر القهوة"
      className="py-10 md:py-14 text-center bg-[#F5E8DA] border-b border-border-default/80"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        {/* Eyebrow Pill */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FAF6F0] border border-[#B99A79]/50 text-[#765333] text-xs font-semibold tracking-wide mb-4">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
            <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
          </svg>
          <span>قائمة أصناف القهوة الحصرية</span>
          <span className="opacity-40" aria-hidden="true">|</span>
          <span className="font-editorial text-xs tracking-normal">DR&apos;s Coffee Catalog</span>
        </div>

        {/* Main Title */}
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#2D1D13] tracking-tight mb-3">
          قائمة أصناف حبوب وخلطات القهوة
        </h1>

        {/* Subtitle */}
        <p className="text-sm sm:text-base md:text-lg text-[#594536] max-w-2xl mx-auto leading-relaxed">
          اختر الصنف والوزن المناسب ابتداءً من 150 جرام، وحدد درجة الطحن المفضلة لتصل إليك قهوتك طازجة داخل مدينة السادات.
        </p>

        {/* Quick Highlights Row */}
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5 mt-6 text-xs font-semibold text-[#594536]">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#FAF6F0]/90 border border-[#D8C1A7]">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#765333" strokeWidth="2" aria-hidden="true">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <span>10 أصناف معتمدة</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#FAF6F0]/90 border border-[#D8C1A7]">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#765333" strokeWidth="2" aria-hidden="true">
              <path d="M12 3v18M3 9h18M5 9l-2 7h6l-2-7M19 9l-2 7h6l-2-7" />
            </svg>
            <span>أوزان تبدأ من 150g حتى 1kg</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#FAF6F0]/90 border border-[#D8C1A7]">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#765333" strokeWidth="2" aria-hidden="true">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            <span>تروفال مول — مدينة السادات</span>
          </span>
        </div>
      </div>
    </section>
  );
}
