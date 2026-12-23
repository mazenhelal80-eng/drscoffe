"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { DEVELOPER_CREDIT, TECH_SUPPORT } from "@/lib/constants/support";

type AdminRole = "super_admin" | "store_manager" | "branch_tablet";

interface NavItem {
  href: string;
  label: string;
  icon: "home" | "orders" | "products" | "customers" | "notifications" | "campaigns" | "offers" | "growth" | "settings";
  exact?: boolean;
  matchPrefixes?: string[];
  roles?: AdminRole[];
}

function SidebarIcon({ name }: { name: NavItem["icon"] }) {
  const cls = "w-4 h-4 shrink-0";
  switch (name) {
    case "home":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <path d="M3 10.5L12 3l9 7.5" />
          <path d="M5 9.5V20h14V9.5" />
        </svg>
      );
    case "orders":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
          <rect x="9" y="3" width="6" height="4" rx="1" />
          <path d="M9 12h6M9 16h4" />
        </svg>
      );
    case "products":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <path d="M21 8l-9-5-9 5 9 5 9-5z" />
          <path d="M3 8v8l9 5 9-5V8" />
        </svg>
      );
    case "customers":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <circle cx="9" cy="7" r="3.5" />
          <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
          <path d="M16 4.5a3 3 0 0 1 0 5.5M21 20c0-2.5-1.6-4.7-4-5.5" />
        </svg>
      );
    case "notifications":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8" />
          <path d="M10.3 20a2 2 0 0 0 3.4 0" />
        </svg>
      );
    case "campaigns":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <path d="M22 2L11 13" />
          <path d="M22 2l-7 20-4-9-9-4 20-7z" />
        </svg>
      );
    case "offers":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V4h9l8.6 8.6a2 2 0 0 1 0 .8z" />
          <circle cx="7.5" cy="8.5" r="1.2" fill="currentColor" />
        </svg>
      );
    case "growth":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <path d="M3 20h18" />
          <path d="M5 16l4-5 4 3 6-8" />
        </svg>
      );
    case "settings":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z" />
        </svg>
      );
  }
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const SIDEBAR_GROUPS: NavGroup[] = [
  {
    title: "العمليات اليومية",
    items: [
      { href: "/admin", label: "الرئيسية", icon: "home", exact: true },
      { href: "/admin/orders", label: "الطلبات", icon: "orders" },
    ],
  },
  {
    title: "الكتالوج",
    items: [
      {
        href: "/admin/products",
        label: "المنتجات والتصنيفات",
        icon: "products",
        matchPrefixes: ["/admin/products", "/admin/categories", "/admin/drinks"],
      },
    ],
  },
  {
    title: "العملاء",
    items: [
      {
        href: "/admin/customers",
        label: "قائمة العملاء",
        icon: "customers",
        roles: ["super_admin", "store_manager"],
      },
    ],
  },
  {
    title: "التسويق والنمو",
    items: [
      {
        href: "/admin/notifications",
        label: "الإشعارات والمشتركون",
        icon: "notifications",
        roles: ["super_admin", "store_manager"],
      },
      {
        href: "/admin/campaigns",
        label: "الحملات",
        icon: "campaigns",
        roles: ["super_admin", "store_manager"],
      },
      {
        href: "/admin/discounts",
        label: "العروض والكوبونات",
        icon: "offers",
        matchPrefixes: ["/admin/discounts", "/admin/coupons"],
        roles: ["super_admin", "store_manager"],
      },
      {
        href: "/admin/growth",
        label: "تقارير الأداء",
        icon: "growth",
        roles: ["super_admin", "store_manager"],
      },
    ],
  },
  {
    title: "النظام",
    items: [{ href: "/admin/settings", label: "الإعدادات والصلاحيات", icon: "settings" }],
  },
];

const PRODUCT_SECTION_TABS = [
  { href: "/admin/products", label: "المنتجات" },
  { href: "/admin/categories", label: "التصنيفات" },
  { href: "/admin/drinks", label: "المشروبات والإضافات" },
];

const OFFERS_SECTION_TABS = [
  { href: "/admin/discounts", label: "العروض التلقائية" },
  { href: "/admin/coupons", label: "كوبونات الترحيب (15%)" },
];

const MARKETING_SECTION_TABS = [
  { href: "/admin/notifications", label: "الإشعارات والمشتركون" },
  { href: "/admin/campaigns", label: "الحملات" },
  { href: "/admin/discounts", label: "العروض والكوبونات", matchPrefixes: ["/admin/discounts", "/admin/coupons"] },
  { href: "/admin/growth", label: "تقارير الأداء" },
];

const ROLE_LABELS: Record<AdminRole, string> = {
  super_admin: "المدير العام",
  store_manager: "مدير المتجر",
  branch_tablet: "تابلت الفرع",
};

interface AdminShellProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export default function AdminShell({
  title,
  subtitle,
  actions,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [adminRole, setAdminRole] = useState<AdminRole | null>(null);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (active && j?.admin) {
          setAdminRole(j.admin.role as AdminRole);
          setAdminEmail(j.admin.email || null);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const handleSignOut = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } finally {
      router.push("/admin/login");
      router.refresh();
    }
  };

  const isItemActive = (item: { href: string; exact?: boolean; matchPrefixes?: string[] }) => {
    if (item.exact) return pathname === item.href;
    if (item.matchPrefixes) {
      return item.matchPrefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
    }
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const isInProducts = ["/admin/products", "/admin/categories", "/admin/drinks"].some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );
  const isInOffers = ["/admin/discounts", "/admin/coupons"].some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );
  const isInMarketing = [
    "/admin/notifications",
    "/admin/campaigns",
    "/admin/discounts",
    "/admin/coupons",
    "/admin/growth",
  ].some((p) => pathname === p || pathname.startsWith(`${p}/`));

  const visibleGroups = SIDEBAR_GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((item) => {
      if (!item.roles || !adminRole) return true;
      return item.roles.includes(adminRole);
    }),
  })).filter((g) => g.items.length > 0);

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#2D1D13] text-[#FAF6F0]">
      {/* Brand Identity Header */}
      <div className="px-5 py-5 border-b border-[#B99A79]/20 flex items-center justify-between gap-2">
        <Link href="/admin" onClick={() => setMobileOpen(false)} className="space-y-0.5 min-w-0">
          <p className="text-base font-extrabold tracking-tight text-[#FAF6F0]">
            Doctor&apos;s Coffee
          </p>
          <p className="text-[11px] font-semibold text-[#D8C1A7] truncate">
            {adminRole ? ROLE_LABELS[adminRole] : "لوحة الإدارة"}
          </p>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="إغلاق القائمة"
          className="lg:hidden p-1.5 rounded-lg bg-white/10 text-[#FAF6F0] text-xs font-bold cursor-pointer"
        >
          ✕
        </button>
      </div>

      {/* Grouped Navigation */}
      <nav
        aria-label="تنقل لوحة الإدارة"
        className="flex-1 overflow-y-auto px-3 py-4 space-y-5"
      >
        {visibleGroups.map((group) => (
          <div key={group.title} className="space-y-1">
            <p className="px-3 text-[11px] font-bold text-[#B99A79] tracking-wide">
              {group.title}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = isItemActive(item);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                        active
                          ? "bg-[#FAF6F0] text-[#2D1D13] shadow-sm"
                          : "text-[#F5E8DA]/85 hover:bg-white/10 hover:text-[#FAF6F0]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <SidebarIcon name={item.icon} />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {active && (
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-[#765333] shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Sidebar Footer Actions */}
      <div className="p-3.5 border-t border-[#B99A79]/20 space-y-2 text-xs">
        {adminEmail && (
          <p className="px-2 text-[11px] text-[#D8C1A7] truncate" dir="ltr">
            {adminEmail}
          </p>
        )}
        <div className="grid grid-cols-2 gap-2">
          <Link
            href="/shop"
            className="text-center px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-[#FAF6F0] font-semibold transition-colors"
          >
            المتجر
          </Link>
          <a
            href={TECH_SUPPORT.getWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="text-center px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-[#D8C1A7] font-semibold transition-colors"
          >
            الدعم الفني
          </a>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="w-full px-3 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-100 border border-red-400/30 font-semibold transition-colors cursor-pointer"
        >
          تسجيل الخروج
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF6F0] flex" dir="rtl">
      {/* Desktop Fixed RTL Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen border-l border-[#D8C1A7]/60 z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[82vw] h-full shadow-2xl">{sidebarContent}</div>
          <button
            type="button"
            aria-label="إغلاق الخلفية"
            onClick={() => setMobileOpen(false)}
            className="flex-1 bg-black/50"
          />
        </div>
      )}

      {/* Main Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-30 bg-[#2D1D13] text-[#FAF6F0] px-4 py-3 flex items-center justify-between gap-3 border-b border-[#B99A79]/25">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="فتح قائمة الإدارة"
            className="px-3 py-1.5 rounded-xl bg-white/12 hover:bg-white/20 text-xs font-bold cursor-pointer"
          >
            ☰ القائمة
          </button>
          <span className="text-sm font-extrabold truncate">لوحة إدارة Doctor&apos;s Coffee</span>
          <Link
            href="/shop"
            className="px-2.5 py-1.5 rounded-xl bg-white/10 text-xs font-semibold"
          >
            المتجر
          </Link>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-14">
          {/* Page Header with Contextual Breadcrumbs */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 mb-6 border-b border-[#D8C1A7]">
            <div className="space-y-1.5 min-w-0">
              {pathname !== "/admin" && (
                <nav
                  aria-label="مسار التنقل"
                  className="flex flex-wrap items-center gap-1.5 text-xs text-[#765333] font-semibold"
                >
                  <Link href="/admin" className="hover:underline">
                    الرئيسية
                  </Link>
                  {isInProducts && (
                    <>
                      <span aria-hidden="true">/</span>
                      <Link href="/admin/products" className="hover:underline">
                        المنتجات والتصنيفات
                      </Link>
                    </>
                  )}
                  {isInMarketing && (
                    <>
                      <span aria-hidden="true">/</span>
                      <span>التسويق والنمو</span>
                    </>
                  )}
                  <span aria-hidden="true">/</span>
                  <span className="text-[#594536]">{title}</span>
                </nav>
              )}
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#2D1D13] tracking-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="text-sm text-[#594536] leading-relaxed">{subtitle}</p>
              )}
            </div>
            {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
          </div>

          {/* Contextual Section Tabs (eliminates clutter & keeps related pages 1 click apart) */}
          {isInProducts && (
            <nav
              aria-label="أقسام المنتجات"
              className="mb-6 flex items-center gap-1.5 overflow-x-auto bg-white p-1.5 rounded-2xl border border-[#D8C1A7]"
            >
              {PRODUCT_SECTION_TABS.map((tab) => {
                const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
                return (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    className={`shrink-0 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                      active
                        ? "bg-[#2D1D13] text-[#FAF6F0]"
                        : "text-[#594536] hover:bg-[#F5E8DA]"
                    }`}
                  >
                    {tab.label}
                  </Link>
                );
              })}
            </nav>
          )}

          {isInMarketing && (
            <div className="mb-6 space-y-2.5">
              <nav
                aria-label="أقسام التسويق والنمو"
                className="flex items-center gap-1.5 overflow-x-auto bg-white p-1.5 rounded-2xl border border-[#D8C1A7]"
              >
                {MARKETING_SECTION_TABS.map((tab) => {
                  const active = isItemActive(tab);
                  return (
                    <Link
                      key={tab.href}
                      href={tab.href}
                      className={`shrink-0 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                        active
                          ? "bg-[#2D1D13] text-[#FAF6F0]"
                          : "text-[#594536] hover:bg-[#F5E8DA]"
                      }`}
                    >
                      {tab.label}
                    </Link>
                  );
                })}
              </nav>

              {isInOffers && (
                <nav
                  aria-label="العروض والكوبونات"
                  className="flex items-center gap-2 text-xs"
                >
                  {OFFERS_SECTION_TABS.map((sub) => {
                    const active = pathname === sub.href;
                    return (
                      <Link
                        key={sub.href}
                        href={sub.href}
                        className={`px-3.5 py-1.5 rounded-xl font-bold border transition-colors ${
                          active
                            ? "bg-[#F5E8DA] text-[#2D1D13] border-[#765333]"
                            : "bg-white text-[#594536] border-[#D8C1A7] hover:bg-[#F5E8DA]/50"
                        }`}
                      >
                        {sub.label}
                      </Link>
                    );
                  })}
                </nav>
              )}
            </div>
          )}

          {children}
        </main>

        {/* Quiet Admin Footer */}
        <footer className="border-t border-[#D8C1A7]/80 bg-[#F5E8DA]/50 mt-auto">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#594536]">
            <a
              href={TECH_SUPPORT.getWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="admin-footer-support-link"
              className="font-semibold text-[#765333] hover:text-[#2D1D13] transition-colors"
            >
              {TECH_SUPPORT.displayNameAr} • {TECH_SUPPORT.ctaLabelAr}
            </a>
            <p data-testid="admin-developer-credit" dir="ltr" className="text-[#594536]/80">
              {DEVELOPER_CREDIT.fullCredit}
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
