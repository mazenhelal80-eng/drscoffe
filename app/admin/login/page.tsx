"use client";

// ==============================================================================
// DR's Coffee — Admin Staff & Branch Login Portal
// File: app/admin/login/page.tsx
// Authenticates store managers and branch tablet accounts with role check.
// ==============================================================================

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // If already authenticated with active admin role, redirect immediately
  useEffect(() => {
    async function checkExistingSession() {
      try {
        const res = await fetch("/api/admin/me");
        if (res.ok) {
          const redirectUrl = searchParams.get("redirect") || "/admin/orders";
          router.replace(redirectUrl);
        }
      } catch {
        // Not authenticated, stay on login page
      }
    }
    checkExistingSession();
  }, [router, searchParams]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const supabase = createClient();
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError || !authData.user) {
        throw new Error(authError?.message || "فشل تسجيل الدخول. يرجى التحقق من البريد وكلمة المرور.");
      }

      // Verify active admin role via server API
      const res = await fetch("/api/admin/me");
      if (!res.ok) {
        // Authenticated user lacks active admin permissions in public.admin_roles
        await supabase.auth.signOut();
        throw new Error("هذا الحساب ليس لديه صلاحية وصول إلى لوحة الإدارة. يرجى مراجعة المشرف.");
      }

      const redirectUrl = searchParams.get("redirect") || "/admin/orders";
      router.push(redirectUrl);
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "حدث خطأ أثناء تسجيل الدخول.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md w-full bg-surface-raised rounded-2xl border border-border-default p-6 sm:p-8 shadow-warm-md space-y-6 text-right">
      {/* Brand Header */}
      <div className="text-center space-y-2">
        <Link href="/" className="inline-block text-2xl font-black text-palette-dark-espresso hover:text-palette-coffee-brown">
          DR&apos;s Coffee
        </Link>
        <div className="inline-block px-3 py-0.5 rounded-full bg-palette-warm-caramel/15 border border-palette-warm-caramel/30 text-palette-coffee-brown text-xs font-bold">
          بوابة الإدارة وفرع السادات
        </div>
        <h1 className="text-lg font-bold text-palette-dark-espresso">
          تسجيل دخول الإدارة وطاقم العمل
        </h1>
        <p className="text-xs text-palette-roasted-brown">
          خاص بالمدير العام، مديري الفروع، وأجهزة التابلت التشغيلية.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
          <span className="font-bold">⚠</span>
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
            className="w-full px-4 py-2.5 rounded-xl border border-border-default bg-surface-base text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palette-warm-caramel text-right"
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
            className="w-full px-4 py-2.5 rounded-xl border border-border-default bg-surface-base text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palette-warm-caramel text-right"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 px-4 rounded-xl bg-palette-coffee-brown hover:bg-palette-warm-caramel text-palette-soft-cream font-bold text-sm shadow-warm-xs transition-colors cursor-pointer disabled:opacity-50"
        >
          {loading ? "جاري التحقق والدخول..." : "تسجيل الدخول"}
        </button>
      </form>

      <div className="text-center pt-2 border-t border-border-subtle">
        <Link href="/" className="text-xs text-palette-roasted-brown hover:text-palette-coffee-brown transition-colors">
          ← العودة للموقع الرئيسي
        </Link>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="min-h-screen bg-bg-primary flex items-center justify-center p-4">
      <Suspense
        fallback={
          <div className="p-8 text-center text-xs text-palette-roasted-brown">
            جاري تهيئة تسجيل الدخول...
          </div>
        }
      >
        <AdminLoginForm />
      </Suspense>
    </div>
  );
}
