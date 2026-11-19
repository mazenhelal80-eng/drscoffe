"use client";

// ==============================================================================
// DR's Coffee — Admin Staff & Branch Login Portal
// File: app/admin/login/page.tsx
// Authenticates store managers and branch tablet accounts.
// ==============================================================================

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) {
        throw new Error(authError.message || "فشل تسجيل الدخول. يرجى التحقق من البريد وكلمة المرور.");
      }

      router.push("/admin/orders");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "حدث خطأ أثناء تسجيل الدخول.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-primary flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-surface-raised rounded-2xl border border-border-default p-6 sm:p-8 shadow-warm-md space-y-6 text-right">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <Link href="/" className="inline-block text-xl font-black text-palette-dark-espresso hover:text-palette-coffee-brown">
            DR&apos;s Coffee
          </Link>
          <h1 className="text-lg font-bold text-palette-dark-espresso">
            تسجيل دخول الإدارة والفرع
          </h1>
          <p className="text-xs text-palette-roasted-brown">
            خاص بطاقم العمل وإدارة فرع مدينة السادات.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
            <span>⚠</span>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-palette-dark-espresso mb-1">
              البريد الإلكتروني المعتمد:
            </label>
            <input
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="manager@drscoffee.com"
              required
              className="w-full px-4 py-2.5 rounded-xl border border-border-default bg-surface-base text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palette-coffee-brown text-right"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-palette-dark-espresso mb-1">
              كلمة المرور:
            </label>
            <input
              type="password"
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full px-4 py-2.5 rounded-xl border border-border-default bg-surface-base text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palette-coffee-brown text-right"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl bg-palette-coffee-brown hover:bg-palette-dark-espresso text-palette-soft-cream font-bold text-sm shadow-warm-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            {loading ? "جاري الدخول..." : "تسجيل الدخول"}
          </button>
        </form>

        <div className="text-center pt-2 border-t border-border-subtle">
          <Link href="/" className="text-xs text-palette-latte hover:text-palette-dark-espresso transition-colors">
            ← العودة للموقع الرئيسي
          </Link>
        </div>
      </div>
    </div>
  );
}
