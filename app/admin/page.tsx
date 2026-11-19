// ==============================================================================
// DR's Coffee — Admin Dashboard Overview
// File: app/admin/page.tsx
// Protected Server Component: Enforces role verification server-side.
// ==============================================================================

import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/security/auth";

export const instant = false;

export default async function AdminDashboardPage() {
  const adminUser = await getCurrentAdmin();

  if (!adminUser) {
    redirect("/admin/login");
  }

  const roleLabel =
    adminUser.role === "super_admin"
      ? "المدير العام (Super Admin)"
      : adminUser.role === "store_manager"
      ? "مدير المتجر (Store Manager)"
      : "تابلت الفرع (Branch Tablet)";

  return (
    <div className="min-h-screen bg-bg-primary pb-20">
      <header className="bg-surface-raised border-b border-border-default px-6 py-4 shadow-warm-xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="text-sm font-black text-palette-dark-espresso hover:text-palette-coffee-brown">
              DR&apos;s Coffee
            </Link>
            <span className="text-border-default">|</span>
            <span className="text-sm font-bold text-palette-dark-espresso">بوابة الإدارة وفرع مدينة السادات</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-block text-xs font-semibold px-2.5 py-1 rounded-full bg-palette-warm-caramel/15 text-palette-coffee-brown border border-palette-warm-caramel/30">
              {roleLabel}
            </span>
            <Link
              href="/admin/orders"
              className="px-4 py-2 rounded-xl bg-palette-coffee-brown hover:bg-palette-warm-caramel text-palette-soft-cream font-bold text-xs transition-colors"
            >
              إدارة الطلبات الحية ⭢
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-10">
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-palette-dark-espresso">
              لوحة العمليات والتحكم
            </h1>
            <span className="text-xs px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold">
              نشط
            </span>
          </div>
          <p className="text-xs sm:text-sm text-palette-roasted-brown">
            مرحباً {adminUser.email ?? "بالإدارة"} — إدارة طلبات البن الطازج، متابعة التوصيل، وتحديث الأسعار والمخزون.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Order Operations Card */}
          <Link
            href="/admin/orders"
            className="group p-6 rounded-2xl bg-surface-raised border border-border-default hover:border-palette-warm-caramel shadow-warm-xs hover:shadow-warm-md transition-all space-y-4"
          >
            <div className="w-12 h-12 rounded-xl bg-palette-warm-cream text-palette-coffee-brown flex items-center justify-center text-2xl group-hover:scale-105 transition-transform">
              📦
            </div>
            <div>
              <h2 className="text-lg font-bold text-palette-dark-espresso group-hover:text-palette-coffee-brown transition-colors">
                إدارة طلبات العملاء (الفرع)
              </h2>
              <p className="text-xs text-palette-roasted-brown mt-1 leading-relaxed">
                مراجعة الطلبات الواردة، تأكيد مصاريف التوصيل هاتفياً، وتحديث حالة التجهيز والتسليم.
              </p>
            </div>
            <div className="text-xs font-bold text-palette-coffee-brown group-hover:text-palette-warm-caramel flex items-center gap-1 transition-colors">
              <span>فتح لوحة الطلبات</span>
              <span>←</span>
            </div>
          </Link>

          {/* Product & Variant Management Card */}
          <Link
            href="/admin/products"
            className="group p-6 rounded-2xl bg-surface-raised border border-border-default hover:border-palette-warm-caramel shadow-warm-xs hover:shadow-warm-md transition-all space-y-4"
          >
            <div className="w-12 h-12 rounded-xl bg-palette-warm-cream text-palette-coffee-brown flex items-center justify-center text-2xl group-hover:scale-105 transition-transform">
              ☕
            </div>
            <div>
              <h2 className="text-lg font-bold text-palette-dark-espresso group-hover:text-palette-coffee-brown transition-colors">
                إدارة المنتجات والأسعار
              </h2>
              <p className="text-xs text-palette-roasted-brown mt-1 leading-relaxed">
                تعديل أسعار أوزان البن (250g، 500g، 1kg)، وإتاحة أو إيقاف توفر الأصناف في المتجر.
              </p>
            </div>
            <div className="text-xs font-bold text-palette-coffee-brown group-hover:text-palette-warm-caramel flex items-center gap-1 transition-colors">
              <span>إدارة الكتالوج</span>
              <span>←</span>
            </div>
          </Link>

          {/* Customer Order Tracking Shortcut */}
          <Link
            href="/track"
            className="group p-6 rounded-2xl bg-surface-raised border border-border-default hover:border-palette-warm-caramel shadow-warm-xs hover:shadow-warm-md transition-all space-y-4"
          >
            <div className="w-12 h-12 rounded-xl bg-palette-warm-cream text-palette-coffee-brown flex items-center justify-center text-2xl group-hover:scale-105 transition-transform">
              🔍
            </div>
            <div>
              <h2 className="text-lg font-bold text-palette-dark-espresso group-hover:text-palette-coffee-brown transition-colors">
                صفحة تتبع الطلبات العامة للعملاء
              </h2>
              <p className="text-xs text-palette-roasted-brown mt-1 leading-relaxed">
                معاينة تجربة العميل أثناء متابعة حالة طلبه برقم الطلب ورمز التتبع السري.
              </p>
            </div>
            <div className="text-xs font-bold text-palette-coffee-brown group-hover:text-palette-warm-caramel flex items-center gap-1 transition-colors">
              <span>معاينة صفحة التتبع</span>
              <span>←</span>
            </div>
          </Link>
        </div>
      </main>
    </div>
  );
}
