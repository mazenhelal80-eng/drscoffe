"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { MAIN_NAV_ITEMS, BRAND_INFO } from "@/lib/constants/navigation";
import { useCart } from "@/lib/context/CartContext";

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

export function MobileMenu({ isOpen, onClose }: MobileMenuProps) {
  const pathname = usePathname();
  const { totalCount, openDrawer, isHydrated } = useCart();
  const menuRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  // Close on Escape key press & handle focus
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.body.style.overflow = "hidden";
      document.addEventListener("keydown", handleKeyDown);
      setTimeout(() => {
        closeBtnRef.current?.focus();
      }, 50);
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  // SVG Icons for each navigation destination
  const getNavIcon = (href: string) => {
    switch (href) {
      case "/":
        return (
          <svg className="w-5 h-5 stroke-current" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
          </svg>
        );
      case "/shop":
        return (
          <svg className="w-5 h-5 stroke-current" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
            <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
            <line x1="6" y1="1" x2="6" y2="4" />
            <line x1="10" y1="1" x2="10" y2="4" />
            <line x1="14" y1="1" x2="14" y2="4" />
          </svg>
        );
      case "/drinks":
        return (
          <svg className="w-5 h-5 stroke-current" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
            <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V8z" />
            <path d="M7 2l1 3M11 2l1 3" />
          </svg>
        );
      case "/about":
        return (
          <svg className="w-5 h-5 stroke-current" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
          </svg>
        );
      case "/wholesale":
        return (
          <svg className="w-5 h-5 stroke-current" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
            <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
          </svg>
        );
      case "/delivery":
        return (
          <svg className="w-5 h-5 stroke-current" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="1" y="6" width="15" height="13" rx="2" />
            <path d="M16 8h4l3 3v6h-7V8z" />
            <circle cx="5.5" cy="18.5" r="2.5" />
            <circle cx="18.5" cy="18.5" r="2.5" />
          </svg>
        );
      case "/contact":
        return (
          <svg className="w-5 h-5 stroke-current" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
        );
      default:
        return null;
    }
  };

  return (
    <>
      {/* Backdrop Overlay */}
      <div
        className={`fixed inset-0 z-50 bg-black/65 backdrop-blur-sm transition-opacity duration-300 ${
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        aria-hidden="true"
        onClick={onClose}
      />

      {/* Slide-out Drawer Panel in Deep Espresso #2D1D13 */}
      <div
        ref={menuRef}
        role="dialog"
        aria-modal="true"
        aria-label="القائمة المتنقلة"
        className={`fixed top-0 bottom-0 right-0 z-50 w-full max-w-[320px] sm:max-w-xs bg-[#2D1D13] border-l border-[#B99A79]/30 shadow-2xl flex flex-col justify-between p-6 transition-transform duration-300 ease-in-out ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between pb-5 border-b border-[#FAF6F0]/15">
          <Link
            href="/"
            onClick={onClose}
            className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B99A79] rounded-md"
            aria-label="DR's Coffee — الصفحة الرئيسية"
          >
            <Image
              src="/brand/logo-light.png"
              alt="شعار DR's Coffee"
              width={110}
              height={36}
              className="h-9 w-auto object-contain"
            />
            <span className="font-editorial text-lg font-bold tracking-wide text-[#FAF6F0]">
              DR&apos;s Coffee
            </span>
          </Link>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="flex items-center justify-center w-10 h-10 rounded-lg text-[#FAF6F0] bg-white/10 border border-white/20 hover:bg-white/20 hover:text-[#D8C1A7] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B99A79] cursor-pointer"
            aria-label="إغلاق القائمة"
          >
            <svg
              className="w-5 h-5 stroke-current"
              viewBox="0 0 24 24"
              fill="none"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Quick Cart Action with High Contrast */}
        <div className="pt-4 pb-1">
          <button
            type="button"
            onClick={() => {
              onClose();
              openDrawer();
            }}
            data-testid="mobile-menu-cart-btn"
            className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-white/10 border border-[#B99A79]/40 text-[#FAF6F0] hover:text-[#D8C1A7] hover:bg-white/20 hover:border-[#D8C1A7] transition-all cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <svg className="w-5 h-5 stroke-current" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 01-8 0" />
              </svg>
              <span className="text-sm font-semibold text-[#FAF6F0]">سلة المشتريات</span>
            </div>
            <span className="flex items-center justify-center min-w-[22px] h-5.5 px-2 text-xs font-bold rounded-full bg-[#D8C1A7] text-[#2D1D13]">
              {isHydrated ? totalCount : 0}
            </span>
          </button>
        </div>

        {/* Navigation Links with High Contrast #FAF6F0 & Active #D8C1A7 */}
        <nav className="flex-1 py-5 overflow-y-auto overflow-x-hidden" aria-label="تنقل القائمة المتنقلة">
          <ul className="flex flex-col gap-2 p-0 m-0 list-none">
            {MAIN_NAV_ITEMS.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    prefetch={item.href === "/" ? undefined : false}
                    onClick={onClose}
                    className={`flex items-center justify-between px-4 py-3.5 rounded-xl text-base transition-all duration-200 border ${
                      isActive
                        ? "bg-white/15 text-[#D8C1A7] border-[#D8C1A7]/40 font-bold shadow-xs"
                        : "text-[#FAF6F0] hover:bg-white/5 hover:text-[#D8C1A7] border-transparent font-medium"
                    } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B99A79]`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`transition-transform duration-200 ${
                          isActive ? "text-[#D8C1A7] scale-110" : "text-[#FAF6F0]"
                        }`}
                        aria-hidden="true"
                      >
                        {getNavIcon(item.href)}
                      </span>
                      <span>{item.label}</span>
                    </div>

                    {isActive && (
                      <span className="w-2 h-2 rounded-full bg-[#D8C1A7]" aria-hidden="true" />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Drawer Footer Actions */}
        <div className="pt-4 border-t border-[#FAF6F0]/15 space-y-3.5">
          <a
            href={BRAND_INFO.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl bg-[#25D366] text-white text-sm font-bold shadow-md hover:brightness-105 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <svg
              className="w-5 h-5 fill-current"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
            </svg>
            <span>واتساب مباشر ({BRAND_INFO.phoneFormatted})</span>
          </a>

          <p className="text-center text-xs text-[#D8C1A7]/90 font-sans">
            تروفال مول — مدينة السادات
          </p>
        </div>
      </div>
    </>
  );
}
