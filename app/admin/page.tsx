// ==============================================================================
// DR's Coffee — Super Admin Overview Dashboard (Upgraded UX & Roadmap)
// File: app/admin/page.tsx
// Protected Server Component with refined typography, SaaS cards & Upcoming Updates.
// ==============================================================================

import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getCurrentAdmin } from "@/lib/security/auth";
import { getAdminClient } from "@/lib/supabase/admin";
import AdminShell from "@/components/admin/AdminShell";

export const instant = false;

const UPCOMING_FEATURES = [
  {
    id: "smart-notifications",
    title: "نظام الإشعارات الذكي",
    description:
      "تنبيهات فورية للطلبات الجديدة، وتحديثات الحالات المهمة، ونشاط المتجر والإشعارات الإدارية اليومية.",
    icon: (
      <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>
    ),
  },
  {
    id: "spin-wheel",
    title: "عجلة الحظ والمكافآت",
    description:
      "عجلة حظ تفاعلية للعملاء بجوائز وعروض قابلة للتخصيص لزيادة التفاعل والولاء خلال الحملات الموسمية.",
    icon: (
      <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4" />
      </svg>
    ),
  },
  {
    id: "advanced-promotions",
    title: "نظام الخصومات والعروض المتقدم",
    description:
      "أكواد كوبونات، شروط ترويجية مرنة، وحملات مجدولة متعددة المستويات لتوسيع قدرات نظام العروض الحالي.",
    icon: (
      <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
        <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
        <line x1="7" y1="7" x2="7.01" y2="7" />
      </svg>
    ),
  },
  {
    id: "sales-analytics",
    title: "تحليلات المبيعات والأداء",
    description:
      "تقارير الإيرادات، الأصناف الأكثر مبيعاً، اتجاهات شراء العملاء، ومؤشرات نمو الفرع بوضوح.",
    icon: (
      <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
        <line x1="18" y1="20" x2="18" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" />
      </svg>
    ),
  },
  {
    id: "customers-loyalty",
    title: "إدارة العملاء والولاء",
    description:
      "ملفات العملاء، سجل المشتريات الكامل، ونقاط الولاء لتشجيع الطلبات المتكررة.",
    icon: (
      <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    id: "content-marketing",
    title: "إدارة المحتوى والتسويق",
    description:
      "تحكم مباشر في بانرات الصفحة الرئيسية، إبراز المنتجات المميزة، وإطلاق الحملات الموسمية.",
    icon: (
      <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M3 9h18M9 21V9" />
      </svg>
    ),
  },
];

export default async function AdminDashboardPage() {
  await connection();
  const adminUser = await getCurrentAdmin();
  if (!adminUser) {
    redirect("/admin/login");
  }

  let stats = {
    products: 0,
    blends: 0,
    drinks: 0,
    categories: 0,
    discounts: 0,
    orders: 0,
  };

  try {
    const db = getAdminClient();
    const [pRes, bRes, drRes, cRes, dRes, oRes] = await Promise.all([
      db.from("products").select("id", { count: "exact", head: true }),
      db.from("products").select("id", { count: "exact", head: true }).in("product_type", ["beans", "coffee"]),
      db.from("products").select("id", { count: "exact", head: true }).in("product_type", ["drinks", "hot_drinks", "cold_drinks"]),
      db.from("categories").select("id", { count: "exact", head: true }),
      db.from("discounts").select("id", { count: "exact", head: true }).eq("is_active", true),
      db.from("orders").select("id", { count: "exact", head: true }),
    ]);
    stats = {
      products: pRes.count ?? 0,
      blends: bRes.count ?? 0,
      drinks: drRes.count ?? 0,
      categories: cRes.count ?? 0,
      discounts: dRes.count ?? 0,
      orders: oRes.count ?? 0,
    };
  } catch {
    // Keep zero fallback if DB temporarily unreachable
  }

  const roleLabel =
    adminUser.role === "super_admin"
      ? "المدير العام (Super Admin)"
      : adminUser.role === "store_manager"
      ? "مدير المتجر (Store Manager)"
      : "تابلت الفرع (Branch Tablet)";

  const kpiCards = [
    {
      label: "إجمالي المنتجات",
      value: stats.products,
      accent: "text-[#2D1D13]",
      href: "/admin/products",
      icon: (
        <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
          <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
        </svg>
      ),
    },
    {
      label: "التصنيفات النشطة",
      value: stats.categories,
      accent: "text-[#2D1D13]",
      href: "/admin/categories",
      icon: (
        <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
        </svg>
      ),
    },
    {
      label: "العروض والخصومات النشطة",
      value: stats.discounts,
      accent: "text-[#A87545]",
      href: "/admin/discounts",
      icon: (
        <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
          <line x1="7" y1="7" x2="7.01" y2="7" />
        </svg>
      ),
    },
    {
      label: "إجمالي الطلبات المسجلة",
      value: stats.orders,
      accent: "text-[#765333]",
      href: "/admin/orders",
      icon: (
        <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
          <line x1="3" y1="6" x2="21" y2="6" />
          <path d="M16 10a4 4 0 01-8 0" />
        </svg>
      ),
    },
  ];

  const modules = [
    {
      href: "/admin/products",
      title: "إدارة المنتجات والأوزان",
      desc: "إضافة وتعديل أصناف البن والمشروبات بحساب تلقائي لأسعار الأوزان من سعر الكيلو مع إمكانية التعديل اليدوي ورفع الصور.",
      badge: `${stats.products} منتج`,
      icon: (
        <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
        </svg>
      ),
    },
    {
      href: "/admin/categories",
      title: "إدارة التصنيفات",
      desc: "إنشاء وتنظيم تصنيفات القهوة والمشروبات والإكسسوارات وترتيب ظهورها وإعادة توزيع المنتجات بأمان.",
      badge: `${stats.categories} تصنيف`,
      icon: (
        <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
        </svg>
      ),
    },
    {
      href: "/admin/drinks",
      title: "قائمة المشروبات والإضافات",
      desc: "تحكم كامل في جميع المشروبات الساخنة والباردة والأقسام والأسعار والإضافات الاختيارية.",
      badge: `${stats.drinks} مشروب`,
      icon: (
        <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
          <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
          <line x1="6" y1="2" x2="6" y2="5" />
          <line x1="10" y1="2" x2="10" y2="5" />
          <line x1="14" y1="2" x2="14" y2="5" />
        </svg>
      ),
    },
    {
      href: "/admin/discounts",
      title: "الخصومات والعروض",
      desc: "إطلاق خصومات بنسبة مئوية أو مبلغ ثابت مع جدولة تواريخ البداية والنهاية وأولوية التطبيق.",
      badge: `${stats.discounts} عرض نشط`,
      icon: (
        <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <circle cx="9" cy="9" r="2" />
          <circle cx="15" cy="15" r="2" />
          <line x1="16" y1="8" x2="8" y2="16" />
          <circle cx="12" cy="12" r="10" />
        </svg>
      ),
    },
    {
      href: "/admin/orders",
      title: "إدارة الطلبات الحية",
      desc: "متابعة طلبات العملاء وتفاصيل الأوزان ودرجات الطحن والمشروبات وتأكيد رسوم التوصيل وتحديث الحالة.",
      badge: `${stats.orders} طلب`,
      icon: (
        <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <path d="M9 11l3 3L22 4" />
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
        </svg>
      ),
    },
    {
      href: "/drinks",
      title: "معاينة قائمة المشروبات العامة",
      desc: "مراجعة تجربة العميل الفعلية في تصفح وتخصيص المشروبات وإضافتها إلى عربة التسوق الموحدة.",
      badge: "واجهة العميل",
      icon: (
        <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      ),
    },
  ];

  return (
    <AdminShell
      title="لوحة التحكم المركزية"
      subtitle={`مرحباً ${adminUser.email ?? "بالإدارة"} — الصلاحية الحالية: ${roleLabel}`}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/products?new&type=beans"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#765333] hover:bg-[#A87545] text-[#FAF6F0] text-xs sm:text-sm font-bold shadow-warm-xs transition-colors"
          >
            <span>+ إضافة توليفة ({stats.blends})</span>
          </Link>
          <Link
            href="/admin/products?newType=drinks"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2D1D13] hover:bg-[#765333] text-[#FAF6F0] text-xs sm:text-sm font-bold shadow-warm-xs transition-colors"
          >
            <span>+ إضافة مشروب ({stats.drinks})</span>
          </Link>
        </div>
      }
    >
      {/* 1. Live KPI Statistics Row */}
      <section aria-label="ملخص الأداء الحالي" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
        {kpiCards.map((kpi) => (
          <Link
            key={kpi.label}
            href={kpi.href}
            className="group p-6 rounded-2xl bg-white border border-[#D8C1A7] hover:border-[#A87545] shadow-warm-xs hover:shadow-warm-md transition-all flex items-start justify-between gap-4"
          >
            <div className="space-y-2">
              <span className="text-sm font-semibold text-[#594536] block">
                {kpi.label}
              </span>
              <span className={`text-3xl sm:text-4xl font-black tracking-tight block ${kpi.accent}`}>
                {kpi.value}
              </span>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[#F5E8DA] text-[#765333] group-hover:bg-[#765333] group-hover:text-[#FAF6F0] flex items-center justify-center shrink-0 transition-colors">
              {kpi.icon}
            </div>
          </Link>
        ))}
      </section>

      {/* 2. Core Management Modules */}
      <section aria-labelledby="admin-modules-heading" className="mb-14">
        <div className="mb-5">
          <h2 id="admin-modules-heading" className="text-xl sm:text-2xl font-bold text-[#2D1D13]">
            إدارة المتجر والعمليات اليومية
          </h2>
          <p className="text-sm text-[#594536] mt-1">
            وصول مباشر وسريع لجميع أدوات التحكم في المنتجات، الأسعار، العروض، والطلبات.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {modules.map((mod) => (
            <Link
              key={mod.href}
              href={mod.href}
              className="group p-6 rounded-2xl bg-white border border-[#D8C1A7] hover:border-[#A87545] shadow-warm-xs hover:shadow-warm-md hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-5 h-full"
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#F5E8DA] text-[#765333] group-hover:bg-[#2D1D13] group-hover:text-[#FAF6F0] flex items-center justify-center shrink-0 transition-colors">
                    {mod.icon}
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#F5E8DA] text-[#765333] border border-[#D8C1A7]">
                    {mod.badge}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-[#2D1D13] group-hover:text-[#765333] transition-colors">
                  {mod.title}
                </h3>

                <p className="text-sm text-[#594536] leading-relaxed">
                  {mod.desc}
                </p>
              </div>

              <div className="pt-3 border-t border-[#F5E8DA] flex items-center justify-between text-sm font-bold text-[#765333] group-hover:text-[#A87545]">
                <span>فتح القسم</span>
                <span aria-hidden="true">←</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Dedicated Upcoming Updates Section ("التحديثات القادمة") */}
      <section
        aria-labelledby="upcoming-updates-heading"
        data-testid="upcoming-updates-section"
        className="pt-10 border-t border-[#D8C1A7]"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2D1D13] text-[#D8C1A7] text-xs font-bold mb-2.5">
              <span>خارطة تطوير منصة DR&apos;s Coffee</span>
            </div>
            <h2
              id="upcoming-updates-heading"
              className="text-xl sm:text-2xl font-bold text-[#2D1D13]"
            >
              التحديثات القادمة
            </h2>
            <p className="text-sm text-[#594536] mt-1">
              مزايا وأدوات نمو مخطط إطلاقها قريباً لتعزيز المبيعات وتجربة العملاء وإدارة الفرع.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {UPCOMING_FEATURES.map((feature) => (
            <article
              key={feature.id}
              className="p-6 rounded-2xl bg-[#F5E8DA]/55 border border-dashed border-[#B99A79] flex flex-col justify-between gap-4 h-full"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#FAF6F0] text-[#765333] border border-[#D8C1A7] flex items-center justify-center shrink-0">
                    {feature.icon}
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#2D1D13] text-[#D8C1A7]">
                    قريباً
                  </span>
                </div>

                <h3 className="text-lg font-bold text-[#2D1D13]">
                  {feature.title}
                </h3>

                <p className="text-sm text-[#594536] leading-relaxed">
                  {feature.description}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </AdminShell>
  );
}
