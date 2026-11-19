import Link from "next/link";

interface BreadcrumbsProps {
  productName: string;
}

export default function Breadcrumbs({ productName }: BreadcrumbsProps) {
  return (
    <nav
      aria-label="مسار التنقل"
      className="flex items-center justify-between flex-wrap gap-3 py-4 border-b border-border-subtle/80 mb-8 text-xs sm:text-sm text-palette-roasted-brown"
    >
      {/* Breadcrumb Items */}
      <ol className="flex items-center gap-2 flex-wrap" role="list">
        <li>
          <Link
            href="/"
            className="hover:text-palette-coffee-brown transition-colors"
          >
            الرئيسية
          </Link>
        </li>
        <li aria-hidden="true" className="text-palette-latte/60">
          /
        </li>
        <li>
          <Link
            href="/shop"
            className="hover:text-palette-coffee-brown transition-colors"
          >
            قائمة القهوة
          </Link>
        </li>
        <li aria-hidden="true" className="text-palette-latte/60">
          /
        </li>
        <li
          aria-current="page"
          className="font-bold text-palette-dark-espresso truncate max-w-[200px] sm:max-w-none"
        >
          {productName}
        </li>
      </ol>

      {/* Return to shop button */}
      <Link
        href="/shop"
        className="inline-flex items-center gap-1.5 font-medium text-palette-coffee-brown hover:text-palette-roasted-brown hover:underline transition-colors shrink-0"
      >
        <span>العودة لقائمة الأصناف</span>
        {/* Forward in RTL is Left */}
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M5 12h14M12 5l7 7-7 7" />
        </svg>
      </Link>
    </nav>
  );
}
