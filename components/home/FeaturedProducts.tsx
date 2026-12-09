import Link from "next/link";
import type { CatalogProduct } from "@/types/commerce";
import ProductCard from "@/components/shop/ProductCard";

interface FeaturedProductsProps {
  products: CatalogProduct[];
  totalCount: number;
}

export default function FeaturedProducts({ products, totalCount }: FeaturedProductsProps) {
  if (products.length === 0) return null;

  return (
    <section
      id="featured-products"
      aria-labelledby="featured-products-title"
      className="py-14 md:py-20 bg-bg-secondary/40 border-t border-border-subtle scroll-mt-16"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10 md:mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-primary/10 border border-brand-primary/20 text-brand-primary text-xs font-semibold tracking-wide mb-3">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
              <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
            </svg>
            <span>القائمة الحصرية</span>
            <span className="opacity-40" aria-hidden="true">|</span>
            <span className="font-editorial text-xs">Featured Roasts</span>
          </div>

          <h2
            id="featured-products-title"
            className="text-2xl sm:text-3xl md:text-4xl font-bold text-palette-dark-espresso tracking-tight mb-3"
          >
            تذوق أصالة DR&apos;s Coffee في كل رشفة
          </h2>

          <p className="text-sm sm:text-base text-palette-roasted-brown leading-relaxed">
            نوفر تشكيلة منتقاة من حبوب القهوة الفاخرة المحضرة بعناية فائقة لتناسب كل ذوق وطريقة تحضير، ابتداءً من 150 جرام.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.slice(0, 4).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        <div className="mt-10 text-center">
          <Link
            href="/shop"
            prefetch={false}
            className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-xl bg-palette-coffee-brown text-palette-soft-cream font-semibold text-sm shadow-warm-xs hover:bg-palette-warm-caramel hover:shadow-warm-sm transition-all duration-200"
          >
            <span>استكشف جميع أصناف الكتالوج ({totalCount} أصناف)</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  );
}
