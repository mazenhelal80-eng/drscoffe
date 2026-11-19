import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16 bg-bg-primary text-center">
      <div className="max-w-md mx-auto space-y-6">
        <div className="w-20 h-20 rounded-3xl bg-palette-warm-beige text-palette-coffee-brown flex items-center justify-center mx-auto shadow-warm-sm border border-border-default">
          <span className="text-3xl" aria-hidden="true">☕</span>
        </div>

        <div className="space-y-2">
          <span className="font-editorial text-sm font-semibold tracking-wider text-palette-latte uppercase block" dir="ltr">
            404 — Page Not Found
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-palette-dark-espresso">
            عذراً، الصفحة أو الصنف غير موجود
          </h1>
          <p className="text-xs sm:text-sm text-palette-roasted-brown leading-relaxed">
            ربما تم نقل هذا الصنف أو تم إدخال الرابط بشكل غير صحيح. يمكنك تصفح قائمة أصناف القهوة المعتمدة في المتجر.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            href="/shop"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-palette-coffee-brown text-palette-soft-cream font-semibold text-xs sm:text-sm shadow-warm-xs hover:bg-palette-roasted-brown transition-colors"
          >
            <span>تصفح قائمة القهوة</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </Link>

          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-surface-raised border border-border-default text-palette-dark-espresso font-semibold text-xs sm:text-sm hover:border-palette-coffee-brown transition-colors"
          >
            <span>العودة للرئيسية</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
