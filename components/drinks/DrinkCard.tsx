"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/data/products";
import { useCart } from "@/lib/context/CartContext";
import type {
  CatalogProduct,
  SelectedCartAddon,
  TemperatureOption,
} from "@/types/commerce";

interface DrinkCardProps {
  drink: CatalogProduct;
}

export default function DrinkCard({ drink }: DrinkCardProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    drink.variants[0]?.id ?? ""
  );
  const [selectedTemp, setSelectedTemp] = useState<TemperatureOption | undefined>(
    drink.temperature_options[0]
  );
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const { addCatalogItem } = useCart();

  const activeVariant =
    drink.variants.find((v) => v.id === selectedVariantId) ?? drink.variants[0];

  if (!activeVariant) return null;

  const selectedAddons: SelectedCartAddon[] = drink.addons
    .filter((a) => selectedAddonIds.includes(a.id))
    .map((a) => ({
      id: a.id,
      name_ar: a.name_ar,
      name_en: a.name_en,
      price: a.price,
    }));

  const addonsTotal = selectedAddons.reduce((sum, a) => sum + a.price, 0);
  const displayFinalPrice = activeVariant.pricing.finalPrice + addonsTotal;
  const displayOriginalPrice = activeVariant.pricing.originalPrice + addonsTotal;

  const toggleAddon = (id: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleAddToCart = () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    addCatalogItem({
      product: drink,
      variant: activeVariant,
      quantity: 1,
      temperature: selectedTemp,
      addons: selectedAddons,
    });
    setAddedFeedback(true);
    setTimeout(() => {
      setAddedFeedback(false);
      setIsSubmitting(false);
    }, 900);
  };

  return (
    <article
      id={`drink-card-${drink.slug}`}
      className="group flex flex-col justify-between h-full bg-surface-raised rounded-2xl border border-border-default hover:border-palette-warm-caramel/75 shadow-warm-xs hover:shadow-warm-md transition-all duration-300 overflow-hidden"
    >
      <div>
        {/* Drink Image (1:1 square) */}
        <div className="relative aspect-square bg-palette-warm-cream/40 overflow-hidden">
          <Link href={`/shop/${drink.slug}`} className="block w-full h-full">
            <Image
              src={drink.image_url}
              alt={drink.name_ar}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover group-hover:scale-105 transition-transform duration-500"
            />
          </Link>

          {/* Active Discount Badge or Product Badge */}
          {activeVariant.pricing.hasDiscount && activeVariant.pricing.discountLabel ? (
            <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold bg-red-600 text-white shadow-xs">
              {activeVariant.pricing.discountLabel}
            </span>
          ) : drink.badge_label ? (
            <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold bg-palette-coffee-brown text-palette-soft-cream shadow-xs">
              {drink.badge_label}
            </span>
          ) : null}

          <span className="absolute bottom-3 right-3 px-2.5 py-0.5 rounded-md text-[10px] font-medium bg-[#2D1D13]/80 text-[#FAF6F0]">
            {drink.category_name_ar}
          </span>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 space-y-3">
          <div>
            <Link href={`/shop/${drink.slug}`} className="block group/title">
              <h3 className="text-base sm:text-lg font-bold text-palette-dark-espresso group-hover/title:text-palette-coffee-brown transition-colors">
                {drink.name_ar}
              </h3>
            </Link>
            {drink.name_en &&
              drink.name_en.trim().toLowerCase() !== drink.name_ar.trim().toLowerCase() && (
                <p className="font-editorial text-xs text-palette-roasted-brown/80" dir="ltr">
                  {drink.name_en}
                </p>
              )}
          </div>

          <p className="text-xs text-palette-roasted-brown leading-relaxed line-clamp-2">
            {drink.description_ar}
          </p>

          {/* Hot / Iced Selector */}
          {drink.temperature_options.length > 0 && (
            <div className="space-y-1">
              <span className="text-[11px] font-bold text-palette-dark-espresso block">
                التقديم:
              </span>
              <div className="flex gap-1.5">
                {drink.temperature_options.map((temp) => {
                  const isSelected = selectedTemp === temp;
                  return (
                    <button
                      key={temp}
                      type="button"
                      onClick={() => setSelectedTemp(temp)}
                      aria-pressed={isSelected}
                      className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-palette-dark-espresso text-palette-soft-cream border-palette-dark-espresso"
                          : "bg-surface-base text-palette-roasted-brown border-border-default hover:bg-palette-warm-cream"
                      }`}
                    >
                      {temp === "hot" ? "ساخن (Hot)" : "مثلج (Iced)"}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Size Variants (only shown when multiple sizes exist) */}
          {drink.variants.length > 1 && (
            <div className="space-y-1">
              <span className="text-[11px] font-bold text-palette-dark-espresso block">
                الحجم:
              </span>
              <div
                className="grid gap-1 p-1 bg-bg-secondary/75 rounded-xl border border-border-default"
                style={{ gridTemplateColumns: `repeat(${drink.variants.length}, minmax(0, 1fr))` }}
              >
                {drink.variants.map((v) => {
                  const isSelected = v.id === activeVariant.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      aria-pressed={isSelected}
                      className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        isSelected
                          ? "bg-palette-coffee-brown text-palette-soft-cream shadow-xs"
                          : "text-palette-roasted-brown hover:text-palette-dark-espresso hover:bg-white/80"
                      }`}
                    >
                      {v.label_ar}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Configurable Extras / Add-ons */}
          {drink.addons.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <span className="text-[11px] font-bold text-palette-dark-espresso block">
                إضافات اختيارية:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {drink.addons.map((addon) => {
                  const checked = selectedAddonIds.includes(addon.id);
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      onClick={() => toggleAddon(addon.id)}
                      aria-pressed={checked}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                        checked
                          ? "bg-palette-warm-caramel text-white border-palette-warm-caramel"
                          : "bg-surface-base text-palette-dark-espresso border-border-default hover:border-palette-warm-caramel"
                      }`}
                    >
                      {addon.name_ar} (+{formatPrice(addon.price)})
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer: Dynamic Price & Add to Cart */}
      <div className="p-4 sm:p-5 pt-3 border-t border-border-subtle bg-bg-primary/50 flex items-center justify-between gap-2">
        <div>
          <span className="text-[10px] text-palette-roasted-brown block font-medium">
            {drink.variants.length > 1 ? `السعر (${activeVariant.label_ar}):` : "السعر:"}
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-base sm:text-lg font-black text-palette-coffee-brown">
              {formatPrice(displayFinalPrice)}
            </span>
            {activeVariant.pricing.hasDiscount && (
              <span className="text-xs text-palette-roasted-brown/70 line-through">
                {formatPrice(displayOriginalPrice)}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleAddToCart}
          disabled={isSubmitting}
          data-testid={`drink-add-btn-${drink.slug}`}
          className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold shadow-warm-xs transition-all cursor-pointer active:scale-95 disabled:opacity-75 ${
            addedFeedback
              ? "bg-palette-warm-caramel text-white"
              : "bg-palette-coffee-brown hover:bg-palette-warm-caramel text-palette-soft-cream"
          }`}
        >
          {addedFeedback ? "تمت الإضافة ✓" : "أضف للعربة"}
        </button>
      </div>
    </article>
  );
}
