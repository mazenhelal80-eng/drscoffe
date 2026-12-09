"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import {
  GrindKey,
  DEFAULT_GRIND,
  PRODUCTS,
  ProductWeightKey,
  getVariantPrice,
  getWeightArabicLabel,
  getWeightGrams,
  isValidGrindKey,
} from "@/lib/data/products";
import { calculateCartLineTotals, roundMoney } from "@/lib/services/pricing";
import {
  type CatalogProduct,
  type CatalogVariant,
  type CommerceProductType,
  type SelectedCartAddon,
  type TemperatureOption,
  type UnifiedCartItem,
  isCoffeeProductType,
} from "@/types/commerce";

export interface StoredCartLine {
  productId: string;
  productSlug: string;
  productNameAr: string;
  productNameEn: string;
  productImage: string;
  productType: CommerceProductType;
  variantId: string;
  variantKey: string;
  variantLabelAr: string;
  variantLabelEn: string;
  weightGrams: number | null;
  grind?: GrindKey;
  temperature?: TemperatureOption;
  addons: SelectedCartAddon[];
  quantity: number;
  originalUnitPrice: number;
  discountAmountPerUnit: number;
  discountLabel: string | null;
}

export interface AddCatalogItemInput {
  product: CatalogProduct;
  variant: CatalogVariant;
  quantity?: number;
  grind?: GrindKey;
  temperature?: TemperatureOption;
  addons?: SelectedCartAddon[];
}

export interface CartToast {
  id: number;
  productNameAr: string;
  summary: string;
}

export interface CartContextType {
  items: UnifiedCartItem[];
  catalogProducts: CatalogProduct[];
  totalCount: number;
  totalWeightGrams: number;
  originalSubtotal: number;
  discountTotal: number;
  subtotal: number;
  isHydrated: boolean;
  isDrawerOpen: boolean;
  toast: CartToast | null;
  dismissToast: () => void;
  /** Primary unified method for adding any coffee, drink, or add-on from the live catalog */
  addCatalogItem: (input: AddCatalogItemInput) => void;
  /** Backward-compatible helper for static slug-based callers */
  addItem: (
    productId: string,
    weight: ProductWeightKey,
    quantity?: number,
    grind?: GrindKey
  ) => void;
  updateQuantity: (itemKey: string, delta: number) => void;
  setQuantity: (itemKey: string, quantity: number) => void;
  updateItemConfig: (
    itemKey: string,
    updates: {
      variant?: CatalogVariant;
      weight?: ProductWeightKey;
      grind?: GrindKey;
      temperature?: TemperatureOption;
    }
  ) => void;
  removeItem: (itemKey: string) => void;
  clearCart: () => void;
  openDrawer: () => void;
  closeDrawer: () => void;
  toggleDrawer: () => void;
}

const STORAGE_KEY = "drs_cart_v1";
const STORAGE_VERSION = 3;

const CartContext = createContext<CartContextType | undefined>(undefined);

export function buildUnifiedCartKey(line: {
  productId: string;
  variantKey: string;
  grind?: GrindKey;
  temperature?: TemperatureOption;
  addons?: Array<{ id: string }>;
}): string {
  const addonSig = (line.addons || [])
    .map((a) => a.id)
    .sort()
    .join(",");
  return [
    line.productId,
    line.variantKey,
    line.grind || "",
    line.temperature || "",
    addonSig,
  ].join("|");
}

function parseStoredCart(raw: unknown): StoredCartLine[] {
  if (!raw || typeof raw !== "object") return [];
  const env = raw as { version?: number; items?: unknown[] };
  if (!Array.isArray(env.items)) return [];

  // v3 unified cart
  if (env.version === STORAGE_VERSION) {
    return (env.items as Partial<StoredCartLine>[]).filter(
      (it): it is StoredCartLine =>
        Boolean(
          it &&
            typeof it.productId === "string" &&
            typeof it.variantKey === "string" &&
            typeof it.quantity === "number" &&
            Number.isInteger(it.quantity) &&
            it.quantity > 0
        )
    );
  }

  // Backward-compatible migration from v1 / v2 localStorage carts
  if (env.version === 1 || env.version === 2) {
    const migrated: StoredCartLine[] = [];
    for (const rawIt of env.items as Array<{
      productId?: string;
      weight?: ProductWeightKey;
      grind?: GrindKey;
      quantity?: number;
    }>) {
      if (!rawIt?.productId || !rawIt?.weight || !rawIt?.quantity) continue;
      const prod = PRODUCTS.find((p) => p.id === rawIt.productId);
      if (!prod) continue;
      const price = getVariantPrice(prod, rawIt.weight);
      migrated.push({
        productId: prod.id,
        productSlug: prod.id,
        productNameAr: prod.name_ar,
        productNameEn: prod.name_en,
        productImage: prod.image,
        productType: "beans",
        variantId: rawIt.weight,
        variantKey: rawIt.weight,
        variantLabelAr: getWeightArabicLabel(rawIt.weight),
        variantLabelEn: rawIt.weight,
        weightGrams: getWeightGrams(rawIt.weight),
        grind: isValidGrindKey(rawIt.grind) ? rawIt.grind : DEFAULT_GRIND,
        addons: [],
        quantity: Math.min(rawIt.quantity, 99),
        originalUnitPrice: price,
        discountAmountPerUnit: 0,
        discountLabel: null,
      });
    }
    return migrated;
  }

  return [];
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [storedItems, setStoredItems] = useState<StoredCartLine[]>([]);
  const [catalogProducts, setCatalogProducts] = useState<CatalogProduct[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [toast, setToast] = useState<CartToast | null>(null);

  // Hydrate from localStorage
  useEffect(() => {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) {
        setStoredItems(parseStoredCart(JSON.parse(data)));
      }
    } catch {
      // Fresh cart
    } finally {
      setIsHydrated(true);
    }
  }, []);

  // Sync live catalog prices & active discounts from server
  useEffect(() => {
    let active = true;
    fetch("/api/catalog")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.success && Array.isArray(data.products)) {
          setCatalogProducts(data.products);
        }
      })
      .catch(() => {
        // Keep current snapshot if offline
      });
    return () => {
      active = false;
    };
  }, []);

  const persistItems = useCallback((itemsToPersist: StoredCartLine[]) => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ version: STORAGE_VERSION, items: itemsToPersist })
      );
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const showToast = useCallback((productNameAr: string, summary: string) => {
    const id = Date.now();
    setToast({ id, productNameAr, summary });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3500);
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const addCatalogItem = useCallback(
    ({
      product,
      variant,
      quantity = 1,
      grind,
      temperature,
      addons = [],
    }: AddCatalogItemInput) => {
      if (quantity <= 0) return;
      const safeGrind = isCoffeeProductType(product.product_type)
        ? isValidGrindKey(grind)
          ? grind
          : DEFAULT_GRIND
        : undefined;

      const newLine: StoredCartLine = {
        productId: product.id,
        productSlug: product.slug,
        productNameAr: product.name_ar,
        productNameEn: product.name_en,
        productImage: product.image_url,
        productType: product.product_type,
        variantId: variant.id,
        variantKey: variant.variant_key,
        variantLabelAr: variant.label_ar,
        variantLabelEn: variant.label_en,
        weightGrams: variant.weight_grams,
        grind: safeGrind,
        temperature,
        addons: [...addons].sort((a, b) => a.id.localeCompare(b.id)),
        quantity: Math.min(quantity, 99),
        originalUnitPrice: variant.pricing.originalPrice,
        discountAmountPerUnit: variant.pricing.discountAmount,
        discountLabel: variant.pricing.discountLabel,
      };

      const targetKey = buildUnifiedCartKey(newLine);

      setStoredItems((prev) => {
        const idx = prev.findIndex((it) => buildUnifiedCartKey(it) === targetKey);
        let next: StoredCartLine[];
        if (idx > -1) {
          next = [...prev];
          next[idx] = {
            ...next[idx],
            quantity: Math.min(next[idx].quantity + newLine.quantity, 99),
            originalUnitPrice: newLine.originalUnitPrice,
            discountAmountPerUnit: newLine.discountAmountPerUnit,
            discountLabel: newLine.discountLabel,
          };
        } else {
          next = [...prev, newLine];
        }
        persistItems(next);
        return next;
      });

      showToast(product.name_ar, variant.label_ar);
    },
    [persistItems, showToast]
  );

  const addItem = useCallback(
    (
      productId: string,
      weight: ProductWeightKey,
      quantity = 1,
      grind: GrindKey = DEFAULT_GRIND
    ) => {
      // Prefer live catalog product if loaded
      const liveProd = catalogProducts.find(
        (p) => p.id === productId || p.slug === productId
      );
      if (liveProd) {
        const liveVar = liveProd.variants.find((v) => v.variant_key === weight);
        if (liveVar) {
          addCatalogItem({ product: liveProd, variant: liveVar, quantity, grind });
          return;
        }
      }

      const fallback = PRODUCTS.find((p) => p.id === productId);
      if (!fallback) return;
      const unitPrice = getVariantPrice(fallback, weight);
      const line: StoredCartLine = {
        productId: fallback.id,
        productSlug: fallback.id,
        productNameAr: fallback.name_ar,
        productNameEn: fallback.name_en,
        productImage: fallback.image,
        productType: "beans",
        variantId: weight,
        variantKey: weight,
        variantLabelAr: getWeightArabicLabel(weight),
        variantLabelEn: weight,
        weightGrams: getWeightGrams(weight),
        grind,
        addons: [],
        quantity: Math.min(quantity, 99),
        originalUnitPrice: unitPrice,
        discountAmountPerUnit: 0,
        discountLabel: null,
      };
      const targetKey = buildUnifiedCartKey(line);
      setStoredItems((prev) => {
        const idx = prev.findIndex((it) => buildUnifiedCartKey(it) === targetKey);
        const next =
          idx > -1
            ? prev.map((it, i) =>
                i === idx ? { ...it, quantity: Math.min(it.quantity + quantity, 99) } : it
              )
            : [...prev, line];
        persistItems(next);
        return next;
      });
      showToast(fallback.name_ar, getWeightArabicLabel(weight));
    },
    [catalogProducts, addCatalogItem, persistItems, showToast]
  );

  const updateQuantity = useCallback(
    (itemKey: string, delta: number) => {
      setStoredItems((prev) => {
        const idx = prev.findIndex((it) => buildUnifiedCartKey(it) === itemKey);
        if (idx === -1) return prev;
        const newQty = prev[idx].quantity + delta;
        const result =
          newQty <= 0
            ? prev.filter((_, i) => i !== idx)
            : prev.map((it, i) => (i === idx ? { ...it, quantity: Math.min(newQty, 99) } : it));
        persistItems(result);
        return result;
      });
    },
    [persistItems]
  );

  const setQuantity = useCallback(
    (itemKey: string, quantity: number) => {
      setStoredItems((prev) => {
        const idx = prev.findIndex((it) => buildUnifiedCartKey(it) === itemKey);
        if (idx === -1) return prev;
        const result =
          quantity <= 0
            ? prev.filter((_, i) => i !== idx)
            : prev.map((it, i) => (i === idx ? { ...it, quantity: Math.min(quantity, 99) } : it));
        persistItems(result);
        return result;
      });
    },
    [persistItems]
  );

  const updateItemConfig = useCallback(
    (
      itemKey: string,
      updates: {
        variant?: CatalogVariant;
        weight?: ProductWeightKey;
        grind?: GrindKey;
        temperature?: TemperatureOption;
      }
    ) => {
      setStoredItems((prev) => {
        const idx = prev.findIndex((it) => buildUnifiedCartKey(it) === itemKey);
        if (idx === -1) return prev;
        const current = prev[idx];
        const nextLine: StoredCartLine = { ...current };

        if (updates.variant) {
          nextLine.variantId = updates.variant.id;
          nextLine.variantKey = updates.variant.variant_key;
          nextLine.variantLabelAr = updates.variant.label_ar;
          nextLine.variantLabelEn = updates.variant.label_en;
          nextLine.weightGrams = updates.variant.weight_grams;
          nextLine.originalUnitPrice = updates.variant.pricing.originalPrice;
          nextLine.discountAmountPerUnit = updates.variant.pricing.discountAmount;
          nextLine.discountLabel = updates.variant.pricing.discountLabel;
        } else if (updates.weight) {
          nextLine.variantKey = updates.weight;
          nextLine.variantLabelAr = getWeightArabicLabel(updates.weight);
          nextLine.variantLabelEn = updates.weight;
          nextLine.weightGrams = getWeightGrams(updates.weight);
          const liveProd = catalogProducts.find(
            (p) => p.id === current.productId || p.slug === current.productSlug
          );
          const liveVar = liveProd?.variants.find((v) => v.variant_key === updates.weight);
          if (liveVar) {
            nextLine.variantId = liveVar.id;
            nextLine.originalUnitPrice = liveVar.pricing.originalPrice;
            nextLine.discountAmountPerUnit = liveVar.pricing.discountAmount;
            nextLine.discountLabel = liveVar.pricing.discountLabel;
          }
        }

        if (updates.grind && isValidGrindKey(updates.grind)) {
          nextLine.grind = updates.grind;
        }
        if (updates.temperature) {
          nextLine.temperature = updates.temperature;
        }

        const nextKey = buildUnifiedCartKey(nextLine);
        if (nextKey === itemKey) return prev;

        const existingIdx = prev.findIndex(
          (it, i) => i !== idx && buildUnifiedCartKey(it) === nextKey
        );

        let result: StoredCartLine[];
        if (existingIdx > -1) {
          result = prev
            .map((it, i) =>
              i === existingIdx
                ? { ...it, quantity: Math.min(it.quantity + current.quantity, 99) }
                : it
            )
            .filter((_, i) => i !== idx);
        } else {
          result = prev.map((it, i) => (i === idx ? nextLine : it));
        }

        persistItems(result);
        return result;
      });
    },
    [catalogProducts, persistItems]
  );

  const removeItem = useCallback(
    (itemKey: string) => {
      setStoredItems((prev) => {
        const result = prev.filter((it) => buildUnifiedCartKey(it) !== itemKey);
        persistItems(result);
        return result;
      });
    },
    [persistItems]
  );

  const clearCart = useCallback(() => {
    setStoredItems([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);
  const toggleDrawer = useCallback(() => setIsDrawerOpen((prev) => !prev), []);

  // Re-validate every line's price & active discount against live catalog when loaded
  const items: UnifiedCartItem[] = useMemo(() => {
    if (!isHydrated) return [];

    return storedItems.map((it) => {
      const liveProd = catalogProducts.find(
        (p) => p.id === it.productId || p.slug === it.productSlug
      );
      const liveVar = liveProd?.variants.find(
        (v) => v.id === it.variantId || v.variant_key === it.variantKey
      );

      const originalUnitPrice = liveVar
        ? liveVar.pricing.originalPrice
        : it.originalUnitPrice;
      const discountAmountPerUnit = liveVar
        ? liveVar.pricing.discountAmount
        : it.discountAmountPerUnit;
      const discountLabel = liveVar
        ? liveVar.pricing.discountLabel
        : it.discountLabel;

      const validatedAddons = (it.addons || []).map((a) => {
        const liveAddon = liveProd?.addons.find((la) => la.id === a.id);
        return liveAddon
          ? { id: liveAddon.id, name_ar: liveAddon.name_ar, name_en: liveAddon.name_en, price: liveAddon.price }
          : a;
      });

      const totals = calculateCartLineTotals(
        originalUnitPrice,
        discountAmountPerUnit,
        validatedAddons,
        it.quantity
      );

      const weightGrams = liveVar ? liveVar.weight_grams : it.weightGrams;

      return {
        key: buildUnifiedCartKey(it),
        productId: liveProd?.id ?? it.productId,
        productSlug: liveProd?.slug ?? it.productSlug,
        productNameAr: liveProd?.name_ar ?? it.productNameAr,
        productNameEn: liveProd?.name_en ?? it.productNameEn,
        productImage: liveProd?.image_url ?? it.productImage,
        productType: liveProd?.product_type ?? it.productType,
        variantId: liveVar?.id ?? it.variantId,
        variantKey: liveVar?.variant_key ?? it.variantKey,
        variantLabelAr: liveVar?.label_ar ?? it.variantLabelAr,
        variantLabelEn: liveVar?.label_en ?? it.variantLabelEn,
        weightGrams,
        grind: it.grind,
        temperature: it.temperature,
        addons: validatedAddons,
        quantity: it.quantity,
        originalUnitPrice,
        discountAmountPerUnit,
        discountLabel,
        addonsUnitTotal: totals.addonsUnitTotal,
        unitPrice: totals.unitPrice,
        lineOriginalTotal: totals.lineOriginalTotal,
        lineDiscountTotal: totals.lineDiscountTotal,
        lineTotal: totals.lineTotal,
        totalWeightGrams: weightGrams ? weightGrams * it.quantity : 0,
      };
    });
  }, [storedItems, catalogProducts, isHydrated]);

  const totalCount = useMemo(
    () => (isHydrated ? items.reduce((s, it) => s + it.quantity, 0) : 0),
    [items, isHydrated]
  );

  const totalWeightGrams = useMemo(
    () => (isHydrated ? items.reduce((s, it) => s + it.totalWeightGrams, 0) : 0),
    [items, isHydrated]
  );

  const originalSubtotal = useMemo(
    () => (isHydrated ? roundMoney(items.reduce((s, it) => s + it.lineOriginalTotal, 0)) : 0),
    [items, isHydrated]
  );

  const discountTotal = useMemo(
    () => (isHydrated ? roundMoney(items.reduce((s, it) => s + it.lineDiscountTotal, 0)) : 0),
    [items, isHydrated]
  );

  const subtotal = useMemo(
    () => (isHydrated ? roundMoney(items.reduce((s, it) => s + it.lineTotal, 0)) : 0),
    [items, isHydrated]
  );

  const value = useMemo(
    () => ({
      items,
      catalogProducts,
      totalCount,
      totalWeightGrams,
      originalSubtotal,
      discountTotal,
      subtotal,
      isHydrated,
      isDrawerOpen,
      toast,
      dismissToast,
      addCatalogItem,
      addItem,
      updateQuantity,
      setQuantity,
      updateItemConfig,
      removeItem,
      clearCart,
      openDrawer,
      closeDrawer,
      toggleDrawer,
    }),
    [
      items,
      catalogProducts,
      totalCount,
      totalWeightGrams,
      originalSubtotal,
      discountTotal,
      subtotal,
      isHydrated,
      isDrawerOpen,
      toast,
      dismissToast,
      addCatalogItem,
      addItem,
      updateQuantity,
      setQuantity,
      updateItemConfig,
      removeItem,
      clearCart,
      openDrawer,
      closeDrawer,
      toggleDrawer,
    ]
  );

  return (
    <CartContext.Provider value={value}>
      {children}
      {/* Subtle Global Add-to-Cart Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          data-testid="cart-toast"
          className="fixed bottom-5 right-4 sm:right-6 z-50 max-w-sm bg-[#2D1D13] text-[#FAF6F0] border border-[#B99A79]/40 rounded-2xl px-4 py-3 shadow-2xl flex items-center gap-3"
        >
          <span className="w-7 h-7 rounded-full bg-[#A87545] text-white flex items-center justify-center shrink-0">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold truncate">تمت الإضافة للعربة: {toast.productNameAr}</p>
            <p className="text-[11px] text-[#D8C1A7] truncate">{toast.summary}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              dismissToast();
              openDrawer();
            }}
            className="px-2.5 py-1 rounded-lg bg-[#FAF6F0]/15 hover:bg-[#FAF6F0]/25 text-[#FAF6F0] text-[11px] font-bold shrink-0 cursor-pointer"
          >
            عرض العربة
          </button>
        </div>
      )}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
