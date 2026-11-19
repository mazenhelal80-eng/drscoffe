"use client";

// ==============================================================================
// DR's Coffee — Admin Products & Variants Management Screen
// File: app/admin/products/page.tsx
// ==============================================================================

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

interface Variant {
  id?: string;
  key?: string;
  variant_key?: string;
  label?: string;
  label_ar?: string;
  price: number;
  is_available: boolean;
}

interface AdminProduct {
  id: string;
  slug: string;
  name_ar: string;
  name_en: string;
  categoryLabel?: string;
  is_published: boolean;
  product_variants?: Variant[];
  variants?: Variant[];
}

export default function AdminProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const handleSignOut = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/admin/login");
      router.refresh();
    } catch {
      router.push("/admin/login");
    }
  };

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/products");
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "فشل تحميل المنتجات.");
      setProducts(data.products || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "حدث خطأ أثناء تحميل المنتجات.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  return (
    <div className="min-h-screen bg-bg-primary pb-20">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-surface-raised border-b border-border-default px-4 sm:px-8 py-3.5 shadow-warm-xs flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/" className="text-sm font-black text-palette-dark-espresso hover:text-palette-coffee-brown">
            DR&apos;s Coffee
          </Link>
          <span className="text-border-default">|</span>
          <h1 className="text-sm sm:text-base font-bold text-palette-dark-espresso">
            إدارة المنتجات والأسعار (10 أصناف بن معتمدة)
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/orders"
            className="px-3 py-1.5 rounded-lg border border-border-default bg-surface-base text-xs font-semibold text-palette-roasted-brown hover:bg-surface-raised transition-colors"
          >
            ← لوحة الطلبات
          </Link>
          <button
            onClick={() => fetchProducts()}
            className="px-3 py-1.5 rounded-lg border border-border-default bg-surface-base text-xs font-semibold text-palette-roasted-brown hover:bg-surface-raised transition-colors cursor-pointer"
          >
            🔄 تحديث
          </button>
          <button
            onClick={handleSignOut}
            className="px-3 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200 text-xs font-bold hover:bg-red-100 transition-colors cursor-pointer"
          >
            تسجيل خروج
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 pt-8">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-palette-dark-espresso">
            قائمة أصناف البن وأوزانها
          </h2>
          <p className="text-xs text-palette-roasted-brown mt-1">
            الأصناف العشرة المعتمدة في متجر DR&apos;s Coffee بمدينة السادات.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 mb-6 flex items-center gap-2">
            <span>⚠</span>
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="p-12 text-center text-sm text-palette-latte">جاري التحميل...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {products.map((product) => {
              const vars = product.product_variants || product.variants || [];
              return (
                <div
                  key={product.id}
                  className="bg-surface-raised rounded-2xl border border-border-default p-5 shadow-warm-xs space-y-4"
                >
                  <div className="flex items-start justify-between border-b border-border-subtle pb-3">
                    <div>
                      <h3 className="font-bold text-sm sm:text-base text-palette-dark-espresso">
                        {product.name_ar}
                      </h3>
                      <span className="text-xs text-palette-latte font-mono block">
                        {product.name_en}
                      </span>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        product.is_published
                          ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                          : "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {product.is_published ? "معروض بالمتجر" : "مخفي"}
                    </span>
                  </div>

                  {/* Variants & Pricing List */}
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-palette-dark-espresso block">
                      الأوزان والأسعار المعتمدة:
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {vars.map((v, i) => (
                        <div
                          key={v.id || i}
                          className="p-2.5 rounded-xl bg-surface-base border border-border-subtle text-center space-y-0.5"
                        >
                          <div className="text-[11px] font-bold text-palette-latte">
                            {v.label_ar || v.label || v.variant_key || v.key}
                          </div>
                          <div className="text-xs sm:text-sm font-black text-palette-dark-espresso">
                            {v.price} ج.م
                          </div>
                          <div className="text-[10px] text-emerald-700 font-medium">
                            {v.is_available ? "متوفر ✓" : "غير متاح ✗"}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
