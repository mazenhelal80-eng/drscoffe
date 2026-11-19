"use client";

interface EmptyStateProps {
  onReset: () => void;
}

export default function EmptyState({ onReset }: EmptyStateProps) {
  return (
    <div className="py-16 px-4 text-center max-w-md mx-auto">
      <div className="w-16 h-16 rounded-2xl bg-palette-warm-beige text-palette-coffee-brown flex items-center justify-center mx-auto mb-4 shadow-warm-xs">
        <svg
          width="32"
          height="32"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
          <line x1="8" y1="11" x2="14" y2="11" />
        </svg>
      </div>

      <h3 className="text-xl font-bold text-palette-dark-espresso mb-2">
        لم نعثر على أصناف تطابق بحثك
      </h3>

      <p className="text-xs sm:text-sm text-palette-roasted-brown leading-relaxed mb-6">
        تأكد من كتابة الكلمات بشكل صحيح، أو جرّب البحث بكلمات عامة مثل (كولومبي، إسبريسو، خلطة)، أو أعد تعيين الفلاتر لعرض كافة المنتجات.
      </p>

      <button
        type="button"
        onClick={onReset}
        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-palette-coffee-brown text-palette-soft-cream font-semibold text-xs sm:text-sm hover:bg-palette-roasted-brown shadow-warm-xs transition-colors cursor-pointer"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
          <path d="M3 3v5h5" />
        </svg>
        <span>إعادة ضبط البحث والفلاتر</span>
      </button>
    </div>
  );
}
