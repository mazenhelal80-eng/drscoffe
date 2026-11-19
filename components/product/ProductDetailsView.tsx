"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Product, ProductWeightKey, WEIGHT_OPTIONS, formatPrice } from "@/lib/data/products";
import { useCart } from "@/lib/context/CartContext";
import Breadcrumbs from "./Breadcrumbs";
import ProductCard from "@/components/shop/ProductCard";
import { ContinueExploring } from "@/components/shared/ContinueExploring";

interface ProductDetailsViewProps {
  product: Product;
  relatedProducts: Product[];
}

export default function ProductDetailsView({
  product,
  relatedProducts,
}: ProductDetailsViewProps) {
  const [selectedWeight, setSelectedWeight] = useState<ProductWeightKey>("250g");
  const [quantity, setQuantity] = useState<number>(1);
  const [addedFeedback, setAddedFeedback] = useState<boolean>(false);
  const { addItem, openDrawer } = useCart();

  const currentPrice = product.prices[selectedWeight];

  const handleAddToCart = () => {
    addItem(product.id, selectedWeight, quantity);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 2000);
    openDrawer();
  };

  return (
    <div className="min-h-screen bg-bg-primary pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 pt-4 sm:pt-6">
        
        {/* Breadcrumb Navigation */}
        <Breadcrumbs productName={product.name_ar} />

        {/* Product Showcase Grid: 2 Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 xl:gap-14 items-start mb-20">
          
          {/* Right Column: Visual Product Image & Badges (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="relative aspect-[4/3] sm:aspect-square rounded-2xl overflow-hidden bg-surface-raised border border-border-default shadow-warm-md">
              <Image
                src={product.image}
                alt={product.name_ar}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 45vw"
                className="object-cover"
              />

              {/* Badge Overlay */}
              {product.badgeLabel ? (
                <span className="absolute top-4 right-4 px-3 py-1 rounded-full text-xs font-bold bg-palette-coffee-brown text-palette-soft-cream shadow-sm">
                  {product.badgeLabel}
                </span>
              ) : product.featured ? (
                <span className="absolute top-4 right-4 px-3 py-1 rounded-full text-xs font-medium bg-palette-roasted-brown/95 text-palette-soft-cream shadow-sm">
                  مختار بعناية
                </span>
              ) : null}

              {/* Category Pill */}
              <span className="absolute bottom-4 right-4 px-3 py-1 rounded-lg text-xs font-medium bg-black/65 backdrop-blur-xs text-white">
                {product.categoryLabel}
              </span>
            </div>

            {/* Quality Trust Badges Box */}
            <div className="p-4 rounded-xl bg-surface-raised border border-border-subtle shadow-warm-xs space-y-2 text-xs text-palette-roasted-brown">
              <div className="flex items-center gap-2">
                <span aria-hidden="true">☕</span>
                <span>تحميص محلي طازج بمعايير DR&apos;s Coffee في مدينة السادات</span>
              </div>
              <div className="flex items-center gap-2">
                <span aria-hidden="true">🛡️</span>
                <span>تغليف ألومنيوم ثلاثي الطبقات بصمام تفريغ أحادي الاتجاه لحفظ الزيوت العطرية</span>
              </div>
              <div className="flex items-center gap-2">
                <span aria-hidden="true">⚡</span>
                <span>طحن مخصص ومجاني حسب أداة التحضير (إسبريسو، فلتر، تركي)</span>
              </div>
            </div>
          </div>

          {/* Left Column: Product Info, Variants & Actions (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Meta Tags: Category & Roast */}
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-brand-primary/10 border border-brand-primary/20 text-brand-primary">
                {product.categoryLabel}
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-medium bg-palette-warm-beige/70 text-palette-roasted-brown border border-border-subtle">
                {product.roastLevel}
              </span>
            </div>

            {/* Titles */}
            <div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-palette-dark-espresso tracking-tight mb-1">
                {product.name_ar}
              </h1>
              <p className="font-editorial text-sm sm:text-base text-palette-latte tracking-wider" dir="ltr">
                {product.name_en}
              </p>
            </div>

            {/* Availability Indicator */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
              <span>متوفر بالمحمصة — طحن طازج وتجهيز فوري عند الطلب</span>
            </div>

            {/* Price Box */}
            <div className="p-4 sm:p-5 rounded-2xl bg-surface-raised border border-border-default/80 shadow-warm-xs">
              <span className="text-xs text-palette-latte block mb-1">
                السعر لـ ({selectedWeight}):
              </span>
              <div className="flex items-baseline gap-2">
                <span data-product-main-price data-price-display className="text-3xl sm:text-4xl font-bold text-palette-coffee-brown">
                  {formatPrice(currentPrice)}
                </span>
                <span className="text-xs text-palette-roasted-brown/70">
                  (شامل القيمة والتحميص)
                </span>
              </div>
            </div>

            {/* Interactive Weight Selector */}
            <div className="space-y-2">
              <span className="text-xs sm:text-sm font-semibold text-palette-dark-espresso block">
                اختر حجم العبوة المطلوب:
              </span>
              <div
                role="group"
                aria-label={`أوزان ${product.name_ar}`}
                className="grid grid-cols-3 gap-2.5"
              >
                {WEIGHT_OPTIONS.map((opt) => {
                  const isSelected = selectedWeight === opt.key;
                  const weightPrice = product.prices[opt.key];

                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setSelectedWeight(opt.key)}
                      aria-pressed={isSelected}
                      className={`p-3 rounded-xl border text-center transition-all duration-200 cursor-pointer ${
                        isSelected
                          ? "bg-palette-coffee-brown text-palette-soft-cream border-palette-coffee-brown shadow-warm-xs ring-2 ring-palette-coffee-brown/20"
                          : "bg-surface-raised hover:bg-palette-warm-beige/40 text-palette-dark-espresso border-border-default/80"
                      }`}
                    >
                      <span className="block font-bold text-xs sm:text-sm">
                        {opt.label}
                      </span>
                      <span
                        className={`block text-[11px] mt-0.5 ${
                          isSelected ? "text-palette-soft-cream/80" : "text-palette-latte"
                        }`}
                      >
                        {formatPrice(weightPrice)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Description */}
            <div className="space-y-2 pt-2">
              <h3 className="text-xs sm:text-sm font-bold text-palette-dark-espresso">
                عن هذا الصنف وطابعه:
              </h3>
              <p className="text-xs sm:text-sm text-palette-roasted-brown leading-relaxed bg-surface-raised/60 p-4 rounded-xl border border-border-subtle">
                {product.description_ar}
              </p>
            </div>

            {/* Brewing Methods */}
            <div className="space-y-2">
              <h3 className="text-xs sm:text-sm font-bold text-palette-dark-espresso">
                طرق التحضير المقترحة:
              </h3>
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="px-3 py-1 rounded-lg bg-surface-raised border border-border-subtle text-palette-roasted-brown">
                  ☕ إسبريسو
                </span>
                <span className="px-3 py-1 rounded-lg bg-surface-raised border border-border-subtle text-palette-roasted-brown">
                  💧 فلتر وتقطير V60
                </span>
                <span className="px-3 py-1 rounded-lg bg-surface-raised border border-border-subtle text-palette-roasted-brown">
                  🔥 قهوة تركي (كنكة)
                </span>
                <span className="px-3 py-1 rounded-lg bg-surface-raised border border-border-subtle text-palette-roasted-brown">
                  🧊 قهوة مثلجة
                </span>
              </div>
            </div>

            {/* Quantity Stepper and Add to Cart CTA */}
            <div className="pt-4 space-y-4">
              <div className="flex items-center gap-4">
                <span className="text-xs sm:text-sm font-semibold text-palette-dark-espresso">
                  الكمية:
                </span>
                <div
                  className="inline-flex items-center rounded-xl border border-border-default bg-surface-raised overflow-hidden shadow-2xs"
                  role="group"
                  aria-label="اختيار الكمية"
                >
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    className="w-10 h-10 flex items-center justify-center text-palette-dark-espresso hover:bg-palette-warm-beige/60 disabled:opacity-40 transition-colors cursor-pointer text-base"
                    aria-label="تقليل الكمية"
                  >
                    -
                  </button>
                  <span
                    data-testid="product-qty-display"
                    className="w-12 text-center text-sm font-bold text-palette-dark-espresso select-none"
                  >
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                    className="w-10 h-10 flex items-center justify-center text-palette-dark-espresso hover:bg-palette-warm-beige/60 transition-colors cursor-pointer text-base"
                    aria-label="زيادة الكمية"
                  >
                    +
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAddToCart}
                data-testid="add-to-cart-btn"
                className="w-full py-4 px-6 rounded-xl bg-palette-coffee-brown hover:bg-palette-dark-espresso text-palette-soft-cream font-bold text-base shadow-warm-xs hover:shadow-warm-md transition-all duration-200 flex items-center justify-center gap-2.5 cursor-pointer active:scale-[0.99]"
                aria-label={`أضف ${product.name_ar} إلى السلة`}
              >
                {addedFeedback ? (
                  <>
                    <svg className="w-5 h-5 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    <span>تمت الإضافة بنجاح ✓</span>
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
                      <line x1="3" y1="6" x2="21" y2="6" />
                      <path d="M16 10a4 4 0 01-8 0" />
                    </svg>
                    <span>أضف إلى السلة ({formatPrice(currentPrice * quantity)})</span>
                  </>
                )}
              </button>

              <div className="flex items-center justify-between text-[11px] text-palette-latte pt-1">
                <span>✓ حبوب بن طازجة ومحمصة دورياً</span>
                <span>✓ الدفع نقداً عند الاستلام (COD)</span>
              </div>
            </div>

          </div>

        </div>

        {/* Related Products Section */}
        {relatedProducts.length > 0 && (
          <section
            aria-labelledby="related-products-title"
            className="pt-12 border-t border-border-default/80"
          >
            <div className="flex items-center justify-between mb-8">
              <div>
                <span className="text-xs font-semibold text-palette-coffee-brown block mb-1">
                  اكتشف المزيد من خياراتنا
                </span>
                <h2
                  id="related-products-title"
                  className="text-xl sm:text-2xl font-bold text-palette-dark-espresso"
                >
                  أصناف أخرى قد تنال إعجابك
                </h2>
              </div>

              <Link
                href="/shop"
                className="text-xs sm:text-sm font-semibold text-palette-coffee-brown hover:underline"
              >
                عرض كل الأصناف (10)
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7 lg:gap-8">
              {relatedProducts.map((related) => (
                <ProductCard key={related.id} product={related} />
              ))}
            </div>
          </section>
        )}

      </div>

      {/* Contextual Exploration */}
      <ContinueExploring
        preset="shop"
        title="استمر في استكشاف خدمات DR's Coffee"
        subtitle="تعرف على سياسة التوصيل بالسادات، أو تتبع شحنتك، أو استفسر عن خدمات توريد الكافيهات."
      />
    </div>
  );
}
