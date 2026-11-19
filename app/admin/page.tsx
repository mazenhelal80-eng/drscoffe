// ==============================================================================
// DR's Coffee — Admin Dashboard Overview
// File: app/admin/page.tsx
// ==============================================================================

import Link from "next/link";

export default function AdminDashboardPage() {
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
          <Link
            href="/admin/orders"
            className="px-4 py-2 rounded-xl bg-palette-coffee-brown hover:bg-palette-dark-espresso text-palette-soft-cream font-bold text-xs transition-colors"
          >
            إدارة الطلبات الحية ⭢
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-10">
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-palette-dark-espresso">
            لوحة العمليات والتحكم
          </h1>
          <p className="text-xs sm:text-sm text-palette-roasted-brown mt-1">
            إدارة طلبات البن الطازج، متابعة التوصيل، وتحديث الأسعار والمخزون.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Order Operations Card */}
          <Link
            href="/admin/orders"
            className="group p-6 rounded-2xl bg-surface-raised border border-border-default hover:border-palette-coffee-brown shadow-warm-xs hover:shadow-warm-md transition-all space-y-4"
          >
            <div className="w-12 h-12 rounded-xl bg-palette-warm-beige/50 text-palette-coffee-brown flex items-center justify-center text-2xl group-hover:scale-105 transition-transform">
              📦
            </div>
            <div>
              <h2 className="text-lg font-bold text-palette-dark-espresso group-hover:text-palette-coffee-brown transition-colors">
                إدارة طلبات العملاء (فرع السادات)
              </h2>
              <p className="text-xs text-palette-roasted-brown mt-1 leading-relaxed">
                مراجعة الطلبات الواردة، تأكيد مصاريف التوصيل هاتفياً، وتحديث حالة التجهيز والتسليم لمندوب التوصيل.
              </p>
            </div>
            <div className="text-xs font-bold text-palette-coffee-brown flex items-center gap-1">
              <span>فتح لوحة الطلبات</span>
              <span>←</span>
            </div>
          </Link>

          {/* Customer Order Tracking Shortcut */}
          <Link
            href="/track"
            className="group p-6 rounded-2xl bg-surface-raised border border-border-default hover:border-palette-coffee-brown shadow-warm-xs hover:shadow-warm-md transition-all space-y-4"
          >
            <div className="w-12 h-12 rounded-xl bg-palette-cream/70 text-palette-coffee-brown flex items-center justify-center text-2xl group-hover:scale-105 transition-transform">
              🔍
            </div>
            <div>
              <h2 className="text-lg font-bold text-palette-dark-espresso group-hover:text-palette-coffee-brown transition-colors">
                صفحة تتبع الطلبات العامة للعملاء
              </h2>
              <p className="text-xs text-palette-roasted-brown mt-1 leading-relaxed">
                عرض تجربة العميل أثناء متابعة حالة طلبه برقم الطلب ورمز التتبع السري.
              </p>
            </div>
            <div className="text-xs font-bold text-palette-coffee-brown flex items-center gap-1">
              <span>معاينة صفحة التتبع</span>
              <span>←</span>
            </div>
          </Link>
        </div>
      </main>
    </div>
  );
}
