"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { DEVELOPER_CREDIT, TECH_SUPPORT } from "@/lib/constants/support";

const ADMIN_NAV_LINKS = [
  { href: "/admin", label: "نظرة عامة", exact: true },
  { href: "/admin/products", label: "المنتجات" },
  { href: "/admin/categories", label: "التصنيفات" },
  { href: "/admin/drinks", label: "المشروبات والإضافات" },
  { href: "/admin/discounts", label: "الخصومات والعروض" },
  { href: "/admin/orders", label: "الطلبات" },
];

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

  const handleSignOut = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } finally {
      router.push("/admin/login");
      router.refresh();
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0] flex flex-col">
      {/* Top Admin Navigation Bar */}
      <header className="sticky top-14 md:top-16 z-30 bg-[#2D1D13] text-[#FAF6F0] border-b border-[#B99A79]/30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 py-3.5">
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="px-3 py-1.5 rounded-xl bg-[#A87545] text-[#FAF6F0] text-xs sm:text-sm font-bold shrink-0">
                لوحة الإدارة
              </span>
              <nav
                aria-label="تنقل لوحة الإدارة"
                className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5"
              >
                {ADMIN_NAV_LINKS.map((item) => {
                  const isActive = item.exact
                    ? pathname === item.href
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`shrink-0 px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors ${
                        isActive
                          ? "bg-[#FAF6F0]/18 text-[#FAF6F0] ring-1 ring-[#D8C1A7]/40"
                          : "text-[#D8C1A7] hover:text-[#FAF6F0] hover:bg-white/10"
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <a
                href={TECH_SUPPORT.getWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-[#D8C1A7] hover:text-[#FAF6F0] text-sm font-semibold transition-colors"
              >
                <span className="w-2 h-2 rounded-full bg-[#25D366]" aria-hidden="true" />
                <span>{TECH_SUPPORT.displayNameAr}</span>
              </a>
              <Link
                href="/shop"
                className="hidden sm:inline-flex items-center px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-[#FAF6F0] text-sm font-semibold transition-colors"
              >
                معاينة المتجر
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="px-3.5 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-100 border border-red-400/35 text-sm font-semibold transition-colors cursor-pointer"
              >
                خروج
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <div className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 pb-5 border-b border-[#D8C1A7]">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#2D1D13] tracking-tight leading-snug">
              {title}
            </h1>
            {subtitle && (
              <p className="text-sm sm:text-base text-[#594536] leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>
          {actions && <div className="flex items-center gap-2.5 flex-wrap">{actions}</div>}
        </div>

        {children}
      </div>

      {/* Admin Dashboard Footer with Technical Support & Developer Signature */}
      <footer className="border-t border-[#D8C1A7] bg-[#F5E8DA]/70 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Technical Support Entry */}
          <a
            href={TECH_SUPPORT.getWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="admin-footer-support-link"
            className="inline-flex items-center gap-2.5 px-4 py-2 rounded-xl bg-[#FAF6F0] hover:bg-[#2D1D13] text-[#2D1D13] hover:text-[#FAF6F0] border border-[#D8C1A7] transition-colors text-sm font-semibold group"
          >
            <svg className="w-4 h-4 fill-current text-[#25D366] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.359 5l-1.422 5.188 5.313-1.391c1.469.797 3.125 1.219 4.719 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.828 14.125c-.25.703-1.422 1.344-1.969 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1-.328-1.719-.641-3.031-1.313-5-4.375-5.156-4.578-.156-.203-1.234-1.641-1.234-3.125 0-1.484.781-2.219 1.063-2.516.281-.297.609-.375.813-.375.203 0 .406.016.594.016.188 0 .438-.078.688.531.25.609.859 2.094.938 2.25.078.156.125.344.031.547-.094.203-.156.328-.313.5-.156.172-.328.391-.469.516-.156.141-.328.297-.141.625.188.328.844 1.391 1.813 2.25 1.25 1.109 2.297 1.453 2.625 1.609.328.156.516.125.719-.094.203-.219.859-1 1.094-1.344.234-.344.469-.297.781-.172.313.125 2 .938 2.344 1.109.344.172.578.266.656.406.078.141.078.828-.172 1.531z" />
            </svg>
            <span>{TECH_SUPPORT.displayNameAr}</span>
            <span className="text-[#B99A79]" aria-hidden="true">•</span>
            <span className="text-xs font-medium text-[#765333] group-hover:text-[#D8C1A7]">
              {TECH_SUPPORT.ctaLabelAr}
            </span>
          </a>

          {/* Discreet Developer Signature */}
          <p
            data-testid="admin-developer-credit"
            className="text-xs sm:text-sm font-editorial tracking-wide text-[#594536]/85 flex items-center gap-2"
            dir="ltr"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#B99A79]" aria-hidden="true" />
            <span>{DEVELOPER_CREDIT.fullCredit}</span>
          </p>
        </div>
      </footer>
    </div>
  );
}
