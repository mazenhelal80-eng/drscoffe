"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  GrindKey,
  DEFAULT_GRIND,
  formatPrice,
  formatTotalWeight,
  getGrindOption,
} from "@/lib/data/products";
import { useCart } from "@/lib/context/CartContext";
import Breadcrumbs from "./Breadcrumbs";
import GrindSelector from "./GrindSelector";
import ProductCard from "@/components/shop/ProductCard";
import { ContinueExploring } from "@/components/shared/ContinueExploring";
import {
  type CatalogProduct,
  type SelectedCartAddon,
  type TemperatureOption,
  isCoffeeProductType,
  isDrinkProductType,
} from "@/types/commerce";

interface ProductDetailsViewProps {
  product: CatalogProduct;
  relatedProducts: CatalogProduct[];
}

export default function ProductDetailsView({
  product,
  relatedProducts,
}: ProductDetailsViewProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    product.variants[0]?.id ?? ""
  );
  const [selectedGrind, setSelectedGrind] = useState<GrindKey>(DEFAULT_GRIND);
  const [selectedTemp, setSelectedTemp] = useState<TemperatureOption | undefined>(
    product.temperature_options[0]
  );
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [activeImage, setActiveImage] = useState<string>(product.image_url);
  const [quantity, setQuantity] = useState<number>(1);
  const [addedFeedback, setAddedFeedback] = useState<boolean>(false);
  const { addCatalogItem } = useCart();

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];

  if (!activeVariant) return null;

  const isCoffee = isCoffeeProductType(product.product_type);
  const isDrink = isDrinkProductType(product.product_type);
  const galleryImages = [product.image_url, ...product.additional_images].filter(Boolean);

  const selectedAddons: SelectedCartAddon[] = product.addons
    .filter((a) => selectedAddonIds.includes(a.id))
    .map((a) => ({
      id: a.id,
      name_ar: a.name_ar,
      name_en: a.name_en,
      price: a.price,
    }));

  const addonsTotal = selectedAddons.reduce((sum, a) => sum + a.price, 0);
  const unitFinalPrice = activeVariant.pricing.finalPrice + addonsTotal;
  const unitOriginalPrice = activeVariant.pricing.originalPrice + addonsTotal;
  const totalFinalPrice = unitFinalPrice * quantity;
  const totalGrams = activeVariant.weight_grams ? activeVariant.weight_grams * quantity : 0;
  const selectedGrindOption = getGrindOption(selectedGrind);

  const handleAddToCart = () => {
    addCatalogItem({
      product,
      variant: activeVariant,
      quantity,
      grind: isCoffee ? selectedGrind : undefined,
      temperature: isDrink ? selectedTemp : undefined,
      addons: selectedAddons,
    });
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1600);
  };

  return (
    <div className="min-h-screen bg-bg-primary pb-28 lg:pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 pt-4 sm:pt-6">
        <Breadcrumbs productName={product.name_ar} />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 xl:gap-14 items-start mb-20">
          {/* Gallery Column (5 cols) */}
          <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-20">
            <div className="relative aspect-[4/3] sm:aspect-square rounded-2xl overflow-hidden bg-surface-raised border border-border-default shadow-warm-md">
              <Image
                src={activeImage}
                alt={product.name_ar}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 45vw"
                className="object-cover"
              />

              {activeVariant.pricing.hasDiscount && activeVariant.pricing.discountLabel ? (
                <span className="absolute top-4 right-4 px-3 py-1 rounded-full text-xs font-bold bg-red-600 text-white shadow-sm">
                  {activeVariant.pricing.discountLabel}
                </span>
              ) : product.badge_label ? (
                <span className="absolute top-4 right-4 px-3 py-1 rounded-full text-xs font-bold bg-palette-coffee-brown text-palette-soft-cream shadow-sm">
                  {product.badge_label}
                </span>
              ) : null}

              <div className="absolute bottom-4 right-4 left-4 flex items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-lg text-xs font-medium bg-[#2D1D13]/80 backdrop-blur-xs text-[#FAF6F0]">
                  {product.category_name_ar}
                </span>
                {product.origin && (
                  <span className="px-3 py-1 rounded-lg text-xs font-bold bg-[#FAF6F0]/95 text-[#2D1D13]">
                    المنشأ: {product.origin}
                  </span>
                )}
              </div>
            </div>

            {/* Thumbnail Strip when multiple images exist */}
            {galleryImages.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {galleryImages.map((imgUrl, idx) => (
                  <button
                    key={imgUrl + idx}
                    type="button"
                    onClick={() => setActiveImage(imgUrl)}
                    className={`relative w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                      activeImage === imgUrl ? "border-palette-coffee-brown" : "border-border-subtle"
                    }`}
                  >
                    <Image src={imgUrl} alt={`${product.name_ar} ${idx + 1}`} fill sizes="64px" className="object-cover" />
                  </button>
                ))}
              </div>
            )}

            {/* Quality Facts */}
            <div className="p-4 rounded-xl bg-surface-raised border border-border-subtle shadow-warm-xs space-y-2.5 text-xs text-palette-roasted-brown">
              <div className="flex items-start gap-2.5">
                <svg className="w-4 h-4 text-palette-coffee-brown shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
                  <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
                </svg>
                <span>تجهيز طازج بمعايير DR&apos;s Coffee في مدينة السادات</span>
              </div>
              <div className="flex items-start gap-2.5">
                <svg className="w-4 h-4 text-palette-coffee-brown shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
                <span>تغليف محكم يحافظ على النضارة والزيوت العطرية</span>
              </div>
            </div>
          </div>

          {/* Product Details & Customization Column (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-palette-coffee-brown/10 border border-palette-coffee-brown/25 text-palette-coffee-brown">
                {product.category_name_ar}
              </span>
              {product.roast_level && (
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-palette-warm-cream text-palette-dark-espresso border border-border-default">
                  {product.roast_level}
                </span>
              )}
              {product.origin && (
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-surface-raised text-palette-roasted-brown border border-border-default">
                  المصدر: {product.origin}
                </span>
              )}
            </div>

            <div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-palette-dark-espresso tracking-tight mb-1">
                {product.name_ar}
              </h1>
              <p className="font-editorial text-sm sm:text-base text-palette-roasted-brown/80 tracking-wider" dir="ltr">
                {product.name_en}
              </p>
            </div>

            <div className="space-y-3">
              <p className="text-sm sm:text-base text-palette-roasted-brown leading-relaxed bg-surface-raised/80 p-4 rounded-xl border border-border-subtle">
                {product.description_ar}
              </p>

              {product.flavor_notes.length > 0 && (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-palette-dark-espresso">النكهات والطابع:</span>
                  {product.flavor_notes.map((note) => (
                    <span
                      key={note}
                      className="px-3 py-1 rounded-lg text-xs font-semibold bg-palette-warm-cream/80 text-palette-coffee-brown border border-border-default"
                    >
                      {note}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Dynamic Price Box (Original + Discounted) */}
            <div className="p-4 sm:p-5 rounded-2xl bg-surface-raised border border-border-default shadow-warm-xs flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-xs text-palette-roasted-brown block mb-0.5 font-medium">
                  السعر ({activeVariant.label_ar}):
                </span>
                <div className="flex items-baseline gap-2.5 flex-wrap">
                  <span data-product-main-price data-price-display className="text-3xl sm:text-4xl font-black text-palette-coffee-brown">
                    {formatPrice(unitFinalPrice)}
                  </span>
                  {activeVariant.pricing.hasDiscount && (
                    <>
                      <span className="text-lg text-palette-roasted-brown/70 line-through font-semibold">
                        {formatPrice(unitOriginalPrice)}
                      </span>
                      {activeVariant.pricing.discountLabel && (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-700">
                          {activeVariant.pricing.discountLabel}
                        </span>
                      )}
                    </>
                  )}
                </div>
              </div>
              {quantity > 1 && (
                <div className="text-left sm:text-right px-3.5 py-2 rounded-xl bg-bg-secondary/70 border border-border-subtle">
                  <span className="text-[11px] text-palette-roasted-brown block">
                    إجمالي {quantity} عبوات{totalGrams > 0 ? ` (${formatTotalWeight(totalGrams)})` : ""}:
                  </span>
                  <span className="text-base font-bold text-palette-dark-espresso">
                    {formatPrice(totalFinalPrice)}
                  </span>
                </div>
              )}
            </div>

            {/* 1. Dynamic Variant Selector */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs sm:text-sm font-bold text-palette-dark-espresso">
                  {isCoffee ? "1. اختر وزن العبوة:" : "1. اختر الحجم:"}
                </span>
                <span className="text-xs font-semibold text-palette-warm-caramel">
                  {activeVariant.label_ar}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {product.variants.map((v) => {
                  const isSelected = v.id === activeVariant.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      aria-pressed={isSelected}
                      className={`p-3 rounded-xl border text-center transition-all duration-200 cursor-pointer ${
                        isSelected
                          ? "bg-palette-coffee-brown text-palette-soft-cream border-palette-coffee-brown shadow-warm-xs ring-2 ring-palette-warm-caramel/30"
                          : "bg-surface-raised hover:bg-palette-warm-cream/60 text-palette-dark-espresso border-border-default"
                      }`}
                    >
                      <span className="block font-bold text-xs sm:text-sm" dir="ltr">
                        {v.label_en || v.variant_key}
                      </span>
                      <span className={`block text-[11px] mt-0.5 font-medium ${isSelected ? "text-palette-soft-cream/90" : "text-palette-roasted-brown"}`}>
                        {formatPrice(v.pricing.finalPrice)}
                      </span>
                      {v.pricing.hasDiscount && (
                        <span className={`block text-[10px] line-through ${isSelected ? "text-white/60" : "text-palette-roasted-brown/60"}`}>
                          {formatPrice(v.pricing.originalPrice)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Coffee Grind Customization */}
            {isCoffee && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs sm:text-sm font-bold text-palette-dark-espresso">
                    2. اختر درجة الطحن:
                  </span>
                  <span className="text-xs font-semibold text-palette-warm-caramel">
                    {selectedGrindOption.shortLabelAr}
                  </span>
                </div>
                <GrindSelector
                  selectedGrind={selectedGrind}
                  onSelect={setSelectedGrind}
                  recommendedGrinds={product.preparation_recommendations as GrindKey[]}
                  variant="detailed"
                  productName={product.name_ar}
                />
              </div>
            )}

            {/* 2. Drink Temperature & Extras */}
            {isDrink && product.temperature_options.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs sm:text-sm font-bold text-palette-dark-espresso block">
                  2. طريقة التقديم:
                </span>
                <div className="flex gap-2.5">
                  {product.temperature_options.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setSelectedTemp(t)}
                      className={`flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold border transition-colors cursor-pointer ${
                        selectedTemp === t
                          ? "bg-palette-dark-espresso text-white border-palette-dark-espresso"
                          : "bg-surface-raised text-palette-dark-espresso border-border-default hover:bg-palette-warm-cream"
                      }`}
                    >
                      {t === "hot" ? "ساخن (Hot)" : "مثلج (Iced)"}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {product.addons.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs sm:text-sm font-bold text-palette-dark-espresso block">
                  إضافات اختيارية:
                </span>
                <div className="flex flex-wrap gap-2">
                  {product.addons.map((addon) => {
                    const checked = selectedAddonIds.includes(addon.id);
                    return (
                      <button
                        key={addon.id}
                        type="button"
                        onClick={() =>
                          setSelectedAddonIds((prev) =>
                            prev.includes(addon.id) ? prev.filter((x) => x !== addon.id) : [...prev, addon.id]
                          )
                        }
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                          checked
                            ? "bg-palette-warm-caramel text-white border-palette-warm-caramel"
                            : "bg-surface-raised text-palette-dark-espresso border-border-default hover:border-palette-warm-caramel"
                        }`}
                      >
                        {addon.name_ar} (+{formatPrice(addon.price)})
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 3. Quantity & Add to Cart CTA */}
            <div className="pt-2 space-y-4">
              <div className="flex items-center justify-between sm:justify-start gap-4">
                <span className="text-xs sm:text-sm font-bold text-palette-dark-espresso">
                  الكمية:
                </span>
                <div className="inline-flex items-center rounded-xl border border-border-default bg-surface-raised overflow-hidden shadow-2xs">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    className="w-10 h-10 flex items-center justify-center font-bold cursor-pointer disabled:opacity-40"
                    aria-label="تقليل الكمية"
                  >
                    -
                  </button>
                  <span data-testid="product-qty-display" className="w-12 text-center text-sm font-bold select-none">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                    className="w-10 h-10 flex items-center justify-center font-bold cursor-pointer"
                    aria-label="زيادة الكمية"
                  >
                    +
                  </button>
                </div>
                {totalGrams > 0 && (
                  <span className="text-xs text-palette-roasted-brown">
                    الوزن الإجمالي: <strong className="text-palette-dark-espresso">{formatTotalWeight(totalGrams)}</strong>
                  </span>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  data-testid="product-add-to-cart-btn"
                  className={`flex-1 py-4 px-6 rounded-xl font-bold text-sm sm:text-base shadow-warm-xs hover:shadow-warm-md transition-all duration-200 cursor-pointer flex items-center justify-center gap-2.5 active:scale-[0.99] ${
                    addedFeedback
                      ? "bg-palette-warm-caramel text-white"
                      : "bg-palette-coffee-brown hover:bg-palette-warm-caramel text-palette-soft-cream"
                  }`}
                >
                  {addedFeedback ? "تمت الإضافة للعربة ✓" : `أضف للعربة — ${formatPrice(totalFinalPrice)}`}
                </button>

                <Link
                  href="/cart"
                  className="py-4 px-5 rounded-xl border-2 border-palette-coffee-brown text-palette-dark-espresso hover:bg-palette-dark-espresso hover:text-palette-soft-cream hover:border-palette-dark-espresso font-bold text-sm text-center transition-colors"
                >
                  عرض العربة
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section aria-labelledby="related-products-title" className="pt-10 border-t border-border-default/80 mb-12">
            <div className="flex items-center justify-between mb-6">
              <h2 id="related-products-title" className="text-xl sm:text-2xl font-bold text-palette-dark-espresso">
                أصناف مشابهة قد تعجبك
              </h2>
              <Link href="/shop" className="text-xs sm:text-sm font-semibold text-palette-coffee-brown hover:underline">
                عرض المتجر
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {relatedProducts.map((related) => (
                <ProductCard key={related.id} product={related} />
              ))}
            </div>
          </section>
        )}

        <ContinueExploring
          preset="shop"
          title="استمر في استكشاف DR's Coffee"
          subtitle="تصفح باقي الأصناف أو قائمة المشروبات."
        />
      </div>

      {/* Sticky Mobile Purchase Bar */}
      <div
        data-testid="mobile-sticky-purchase-bar"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FAF6F0]/95 backdrop-blur-md border-t border-border-default px-4 py-3 shadow-[0_-4px_20px_rgba(45,29,19,0.12)]"
      >
        <div className="max-w-lg mx-auto flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] text-palette-roasted-brown truncate">
              <span className="font-semibold">{activeVariant.label_en || activeVariant.label_ar}</span>
              {isCoffee && ` • ${selectedGrindOption.shortLabelAr}`}
              {quantity > 1 ? ` × ${quantity}` : ""}
            </div>
            <div className="text-base font-black text-palette-coffee-brown">
              {formatPrice(totalFinalPrice)}
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddToCart}
            className="shrink-0 px-5 py-2.5 rounded-xl bg-palette-coffee-brown hover:bg-palette-warm-caramel text-palette-soft-cream font-bold text-xs sm:text-sm shadow-warm-xs active:scale-95 transition-all cursor-pointer"
          >
            {addedFeedback ? "تمت الإضافة ✓" : "أضف للعربة"}
          </button>
        </div>
      </div>
    </div>
  );
}
