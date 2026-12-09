"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  GrindKey,
  DEFAULT_GRIND,
  formatPrice,
} from "@/lib/data/products";
import { useCart } from "@/lib/context/CartContext";
import GrindSelector from "./GrindSelector";
import {
  type CatalogProduct,
  type SelectedCartAddon,
  type TemperatureOption,
  isCoffeeProductType,
  isDrinkProductType,
} from "@/types/commerce";

interface QuickViewModalProps {
  product: CatalogProduct;
  initialVariantId?: string;
  initialGrind?: GrindKey;
  isOpen: boolean;
  onClose: () => void;
}

export default function QuickViewModal({
  product,
  initialVariantId,
  initialGrind,
  isOpen,
  onClose,
}: QuickViewModalProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    initialVariantId ?? product.variants[0]?.id ?? ""
  );
  const [selectedGrind, setSelectedGrind] = useState<GrindKey>(
    initialGrind ?? DEFAULT_GRIND
  );
  const [selectedTemp, setSelectedTemp] = useState<TemperatureOption | undefined>(
    product.temperature_options[0]
  );
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [quantity, setQuantity] = useState<number>(1);
  const { addCatalogItem } = useCart();

  const isCoffee = isCoffeeProductType(product.product_type);
  const isDrink = isDrinkProductType(product.product_type);

  useEffect(() => {
    if (isOpen) {
      setSelectedVariantId(initialVariantId ?? product.variants[0]?.id ?? "");
      setSelectedGrind(initialGrind ?? DEFAULT_GRIND);
      setSelectedTemp(product.temperature_options[0]);
      setSelectedAddonIds([]);
      setQuantity(1);
    }
  }, [isOpen, initialVariantId, initialGrind, product]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", handleKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];
  if (!activeVariant) return null;

  const selectedAddons: SelectedCartAddon[] = product.addons
    .filter((a) => selectedAddonIds.includes(a.id))
    .map((a) => ({
      id: a.id,
      name_ar: a.name_ar,
      name_en: a.name_en,
      price: a.price,
    }));

  const addonsTotal = selectedAddons.reduce((sum, a) => sum + a.price, 0);
  const unitFinal = activeVariant.pricing.finalPrice + addonsTotal;
  const unitOriginal = activeVariant.pricing.originalPrice + addonsTotal;
  const totalFinal = unitFinal * quantity;

  const handleAdd = () => {
    addCatalogItem({
      product,
      variant: activeVariant,
      quantity,
      grind: isCoffee ? selectedGrind : undefined,
      temperature: isDrink ? selectedTemp : undefined,
      addons: selectedAddons,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={`quickview-title-${product.id}`}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/65 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bg-surface-raised rounded-2xl border border-border-default max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl text-right"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-3.5 bg-surface-raised/95 backdrop-blur-xs border-b border-border-subtle">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-palette-warm-caramel">معاينة وتخصيص سريع</span>
            <span className="text-border-default">|</span>
            <span className="text-xs text-palette-roasted-brown">{product.category_name_ar}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق المعاينة السريعة"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-palette-roasted-brown hover:text-palette-dark-espresso hover:bg-palette-warm-cream transition-colors cursor-pointer"
          >
            ×
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row gap-4 sm:gap-5">
            <div className="relative w-full sm:w-40 aspect-[4/3] sm:aspect-square rounded-xl overflow-hidden bg-palette-warm-cream/40 shrink-0 border border-border-subtle">
              <Image src={product.image_url} alt={product.name_ar} fill sizes="160px" className="object-cover" />
              {activeVariant.pricing.hasDiscount && activeVariant.pricing.discountLabel && (
                <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-600 text-white">
                  {activeVariant.pricing.discountLabel}
                </span>
              )}
            </div>

            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                {product.roast_level && (
                  <span className="text-[11px] font-bold text-palette-warm-caramel">{product.roast_level}</span>
                )}
                {product.origin && (
                  <span className="text-[11px] px-2 py-0.5 rounded-md bg-palette-warm-cream text-palette-dark-espresso font-medium">
                    المصدر: {product.origin}
                  </span>
                )}
              </div>

              <h2 id={`quickview-title-${product.id}`} className="text-xl font-bold text-palette-dark-espresso">
                {product.name_ar}
              </h2>
              <p className="font-editorial text-xs text-palette-roasted-brown/80" dir="ltr">
                {product.name_en}
              </p>
              <p className="text-xs text-palette-roasted-brown leading-relaxed">
                {product.description_ar}
              </p>
            </div>
          </div>

          {/* Variant Selector */}
          <div className="space-y-2 pt-2 border-t border-border-subtle">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-palette-dark-espresso">
                {isDrink ? "1. اختر الحجم:" : "1. اختر وزن العبوة:"}
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-sm font-black text-palette-coffee-brown">{formatPrice(unitFinal)}</span>
                {activeVariant.pricing.hasDiscount && (
                  <span className="text-xs text-palette-roasted-brown/70 line-through">{formatPrice(unitOriginal)}</span>
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {product.variants.map((v) => {
                const isSelected = v.id === activeVariant.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariantId(v.id)}
                    aria-pressed={isSelected}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      isSelected
                        ? "bg-palette-coffee-brown text-palette-soft-cream border-palette-coffee-brown shadow-xs"
                        : "bg-surface-base hover:bg-palette-warm-cream/60 text-palette-dark-espresso border-border-default"
                    }`}
                  >
                    <span className="block text-xs font-bold">{v.label_en || v.label_ar}</span>
                    <span className={`block text-[11px] mt-0.5 ${isSelected ? "text-white/90" : "text-palette-roasted-brown"}`}>
                      {formatPrice(v.pricing.finalPrice)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Grind Selection (Coffee only) */}
          {isCoffee && (
            <div className="space-y-2 pt-2 border-t border-border-subtle">
              <span className="text-xs font-bold text-palette-dark-espresso block">
                2. اختر درجة الطحن:
              </span>
              <GrindSelector
                selectedGrind={selectedGrind}
                onSelect={setSelectedGrind}
                recommendedGrinds={product.preparation_recommendations as GrindKey[]}
                variant="detailed"
                productName={product.name_ar}
              />
            </div>
          )}

          {/* Temperature & Extras (Drinks only) */}
          {isDrink && product.temperature_options.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-border-subtle">
              <span className="text-xs font-bold text-palette-dark-espresso block">طريقة التقديم:</span>
              <div className="flex gap-2">
                {product.temperature_options.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setSelectedTemp(t)}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                      selectedTemp === t
                        ? "bg-palette-dark-espresso text-white border-palette-dark-espresso"
                        : "bg-surface-base text-palette-dark-espresso border-border-default"
                    }`}
                  >
                    {t === "hot" ? "ساخن (Hot)" : "مثلج (Iced)"}
                  </button>
                ))}
              </div>
            </div>
          )}

          {product.addons.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-border-subtle">
              <span className="text-xs font-bold text-palette-dark-espresso block">إضافات اختيارية:</span>
              <div className="flex flex-wrap gap-2">
                {product.addons.map((a) => {
                  const checked = selectedAddonIds.includes(a.id);
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() =>
                        setSelectedAddonIds((prev) =>
                          prev.includes(a.id) ? prev.filter((x) => x !== a.id) : [...prev, a.id]
                        )
                      }
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                        checked
                          ? "bg-palette-warm-caramel text-white border-palette-warm-caramel"
                          : "bg-surface-base text-palette-dark-espresso border-border-default"
                      }`}
                    >
                      {a.name_ar} (+{formatPrice(a.price)})
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity & Actions */}
          <div className="pt-3 border-t border-border-subtle flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex items-center justify-between sm:justify-start gap-3">
              <span className="text-xs font-bold text-palette-dark-espresso">الكمية:</span>
              <div className="inline-flex items-center rounded-xl border border-border-default bg-surface-base overflow-hidden">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  className="w-9 h-9 flex items-center justify-center font-bold cursor-pointer disabled:opacity-40"
                >
                  -
                </button>
                <span className="w-10 text-center text-sm font-bold">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                  className="w-9 h-9 flex items-center justify-center font-bold cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-1 sm:justify-end">
              <button
                type="button"
                onClick={handleAdd}
                data-testid={`quickview-add-btn-${product.slug}`}
                className="flex-1 sm:flex-none px-6 py-3 rounded-xl bg-palette-coffee-brown hover:bg-palette-warm-caramel text-palette-soft-cream font-bold text-sm shadow-warm-xs transition-colors cursor-pointer"
              >
                أضف للعربة — {formatPrice(totalFinal)}
              </button>
              <Link
                href={`/shop/${product.slug}`}
                onClick={onClose}
                className="px-4 py-3 rounded-xl border border-border-default bg-surface-base hover:bg-palette-warm-cream text-palette-dark-espresso text-xs font-semibold transition-colors"
              >
                كل التفاصيل
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
