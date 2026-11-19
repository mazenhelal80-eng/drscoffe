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
  Product,
  ProductWeightKey,
  PRODUCTS,
} from "@/lib/data/products";

export interface StoredCartItem {
  productId: string;
  weight: ProductWeightKey;
  quantity: number;
}

export interface StoredCartEnvelope {
  version: number;
  items: StoredCartItem[];
}

export interface CartItem {
  key: string;
  productId: string;
  weight: ProductWeightKey;
  quantity: number;
  product: Product;
  unitPrice: number;
  lineTotal: number;
}

export interface CartContextType {
  items: CartItem[];
  totalCount: number;
  subtotal: number;
  isHydrated: boolean;
  isDrawerOpen: boolean;
  addItem: (productId: string, weight: ProductWeightKey, quantity?: number) => void;
  updateQuantity: (productId: string, weight: ProductWeightKey, delta: number) => void;
  setQuantity: (productId: string, weight: ProductWeightKey, quantity: number) => void;
  removeItem: (productId: string, weight: ProductWeightKey) => void;
  clearCart: () => void;
  openDrawer: () => void;
  closeDrawer: () => void;
  toggleDrawer: () => void;
}

const STORAGE_KEY = "drs_cart_v1";
const STORAGE_VERSION = 1;
const VALID_WEIGHTS: ProductWeightKey[] = ["250g", "500g", "1000g"];

const CartContext = createContext<CartContextType | undefined>(undefined);

function validateStoredItems(raw: unknown): StoredCartItem[] {
  if (!raw || typeof raw !== "object") return [];
  const envelope = raw as Partial<StoredCartEnvelope>;
  if (envelope.version !== STORAGE_VERSION || !Array.isArray(envelope.items)) {
    return [];
  }

  const validItems: StoredCartItem[] = [];
  for (const it of envelope.items) {
    if (
      it &&
      typeof it.productId === "string" &&
      VALID_WEIGHTS.includes(it.weight as ProductWeightKey) &&
      typeof it.quantity === "number" &&
      Number.isInteger(it.quantity) &&
      it.quantity > 0
    ) {
      // Must exist in verified PRODUCTS catalog
      const exists = PRODUCTS.some((p) => p.id === it.productId);
      if (exists) {
        validItems.push({
          productId: it.productId,
          weight: it.weight as ProductWeightKey,
          quantity: Math.min(it.quantity, 99),
        });
      }
    }
  }

  return validItems;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [storedItems, setStoredItems] = useState<StoredCartItem[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Hydrate from localStorage once on client mount
  useEffect(() => {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) {
        const parsed = JSON.parse(data);
        const valid = validateStoredItems(parsed);
        setStoredItems(valid);
      }
    } catch (err) {
      console.warn("Failed to read cart from localStorage, initializing fresh cart.", err);
    } finally {
      setIsHydrated(true);
    }
  }, []);

  // Save changes to localStorage after hydration
  const persistItems = useCallback((itemsToPersist: StoredCartItem[]) => {
    try {
      const payload: StoredCartEnvelope = {
        version: STORAGE_VERSION,
        items: itemsToPersist,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (err) {
      console.warn("Failed to save cart to localStorage", err);
    }
  }, []);

  const addItem = useCallback(
    (productId: string, weight: ProductWeightKey, quantity = 1) => {
      if (quantity <= 0) return;
      const productExists = PRODUCTS.some((p) => p.id === productId);
      if (!productExists) return;

      setStoredItems((prev) => {
        const index = prev.findIndex(
          (it) => it.productId === productId && it.weight === weight
        );

        let next: StoredCartItem[];
        if (index > -1) {
          next = [...prev];
          const newQty = Math.min(next[index].quantity + quantity, 99);
          next[index] = { ...next[index], quantity: newQty };
        } else {
          next = [...prev, { productId, weight, quantity: Math.min(quantity, 99) }];
        }

        persistItems(next);
        return next;
      });
    },
    [persistItems]
  );

  const updateQuantity = useCallback(
    (productId: string, weight: ProductWeightKey, delta: number) => {
      setStoredItems((prev) => {
        const index = prev.findIndex(
          (it) => it.productId === productId && it.weight === weight
        );
        if (index === -1) return prev;

        const next = [...prev];
        const newQty = next[index].quantity + delta;

        let result: StoredCartItem[];
        if (newQty <= 0) {
          result = next.filter((_, i) => i !== index);
        } else {
          next[index] = { ...next[index], quantity: Math.min(newQty, 99) };
          result = next;
        }

        persistItems(result);
        return result;
      });
    },
    [persistItems]
  );

  const setQuantity = useCallback(
    (productId: string, weight: ProductWeightKey, quantity: number) => {
      setStoredItems((prev) => {
        const index = prev.findIndex(
          (it) => it.productId === productId && it.weight === weight
        );
        if (index === -1) return prev;

        let result: StoredCartItem[];
        if (quantity <= 0) {
          result = prev.filter((_, i) => i !== index);
        } else {
          const next = [...prev];
          next[index] = { ...next[index], quantity: Math.min(quantity, 99) };
          result = next;
        }

        persistItems(result);
        return result;
      });
    },
    [persistItems]
  );

  const removeItem = useCallback(
    (productId: string, weight: ProductWeightKey) => {
      setStoredItems((prev) => {
        const result = prev.filter(
          (it) => !(it.productId === productId && it.weight === weight)
        );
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
    } catch (err) {
      console.warn("Failed to clear cart storage", err);
    }
  }, []);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);
  const toggleDrawer = useCallback(() => setIsDrawerOpen((prev) => !prev), []);

  // Compute live cart items strictly linked to verified PRODUCTS catalog
  const items: CartItem[] = useMemo(() => {
    if (!isHydrated) return [];

    const computed: CartItem[] = [];
    for (const it of storedItems) {
      const prod = PRODUCTS.find((p) => p.id === it.productId);
      if (!prod) continue;

      const unitPrice = prod.prices[it.weight] ?? 0;
      computed.push({
        key: `${it.productId}_${it.weight}`,
        productId: it.productId,
        weight: it.weight,
        quantity: it.quantity,
        product: prod,
        unitPrice,
        lineTotal: unitPrice * it.quantity,
      });
    }

    return computed;
  }, [storedItems, isHydrated]);

  const totalCount = useMemo(() => {
    if (!isHydrated) return 0;
    return items.reduce((sum, item) => sum + item.quantity, 0);
  }, [items, isHydrated]);

  const subtotal = useMemo(() => {
    if (!isHydrated) return 0;
    return items.reduce((sum, item) => sum + item.lineTotal, 0);
  }, [items, isHydrated]);

  const value = useMemo(
    () => ({
      items,
      totalCount,
      subtotal,
      isHydrated,
      isDrawerOpen,
      addItem,
      updateQuantity,
      setQuantity,
      removeItem,
      clearCart,
      openDrawer,
      closeDrawer,
      toggleDrawer,
    }),
    [
      items,
      totalCount,
      subtotal,
      isHydrated,
      isDrawerOpen,
      addItem,
      updateQuantity,
      setQuantity,
      removeItem,
      clearCart,
      openDrawer,
      closeDrawer,
      toggleDrawer,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
