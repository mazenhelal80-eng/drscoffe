"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { MAIN_NAV_ITEMS, BRAND_INFO } from "@/lib/constants/navigation";
import { NavCartButton } from "./NavCartButton";
import { MobileMenu } from "./MobileMenu";

export function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  // Scroll listener to toggle subtle elevation and deeper espresso background
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  return (
    <>
      <header
        role="banner"
        className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 ${
          isScrolled
            ? "bg-[#2D1D13] border-b border-[#B99A79]/35 shadow-[0_4px_24px_rgba(0,0,0,0.45)] h-14 md:h-16"
            : "bg-[#2D1D13] border-b border-[#B99A79]/20 h-14 md:h-16"
        }`}
      >
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 xl:px-10 flex items-center justify-between">
          
          {/* 1. Official Brand Logo (Right side in RTL) */}
          <div className="flex items-center shrink-0">
            <Link
              href="/"
              onClick={() => {
                if (pathname === "/") {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}
              className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B99A79] rounded-md group"
              aria-label="DR's Coffee — الصفحة الرئيسية"
            >
              <Image
                src="/brand/logo-light.png"
                alt="شعار DR's Coffee"
                width={120}
                height={40}
                priority
                className="h-9 md:h-10 w-auto object-contain transition-transform duration-200 group-hover:scale-105"
              />
              <span className="font-editorial text-lg md:text-xl font-bold tracking-wide text-[#FAF6F0] group-hover:text-[#D8C1A7] transition-colors">
                DR&apos;s Coffee
              </span>
            </Link>
          </div>

          {/* 2. Main Desktop Navigation Links (Center in RTL) */}
          <nav
            className="hidden lg:flex items-center gap-7 xl:gap-9"
            aria-label="التنقل الرئيسي"
          >
            {MAIN_NAV_ITEMS.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={item.href === "/" ? undefined : false}
                  onClick={() => {
                    if (item.href === "/" && pathname === "/") {
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }
                  }}
                  className={`group relative py-2 text-sm xl:text-base transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B99A79] rounded-sm ${
                    isActive
                      ? "text-[#D8C1A7] font-semibold"
                      : "text-[#FAF6F0] hover:text-[#D8C1A7] font-medium"
                  }`}
                  aria-current={isActive ? "page" : undefined}
                >
                  <span>{item.label}</span>
                  {/* Subtle Underline Active Indicator in Sand */}
                  <span
                    className={`absolute bottom-0 inset-x-0 h-[2px] transition-transform duration-200 origin-right ${
                      isActive
                        ? "scale-x-100 bg-[#D8C1A7]"
                        : "scale-x-0 bg-[#D8C1A7] group-hover:scale-x-100"
                    }`}
                    aria-hidden="true"
                  />
                </Link>
              );
            })}
          </nav>

          {/* 3. Action Group (Left side in RTL: WhatsApp + Cart + Mobile Toggle) */}
          <div className="flex items-center gap-3 shrink-0">
            {/* Direct WhatsApp link with high contrast */}
            <a
              href={BRAND_INFO.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center justify-center w-9 h-9 md:w-10 md:h-10 rounded-full bg-white/10 border border-[#B99A79]/40 text-[#FAF6F0] hover:bg-[#25D366] hover:border-[#25D366] hover:text-white transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366]"
              aria-label={`محادثة واتساب الرسمية (${BRAND_INFO.phoneFormatted})`}
              title={`محادثة واتساب الرسمية (${BRAND_INFO.phoneFormatted})`}
            >
              <svg
                className="w-4 h-4 md:w-5 md:h-5 fill-current"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
              </svg>
            </a>

            {/* Shopping Cart Button */}
            <NavCartButton />

            {/* Mobile / Tablet Hamburger Toggle Button with high contrast */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className="lg:hidden flex items-center justify-center w-9 h-9 md:w-10 md:h-10 rounded-lg text-[#FAF6F0] bg-white/10 border border-[#B99A79]/40 hover:bg-white/20 hover:border-[#D8C1A7] hover:text-[#D8C1A7] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B99A79] cursor-pointer"
              aria-label="فتح القائمة"
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-navigation-menu"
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
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
          </div>

        </div>
      </header>

      {/* Mobile Menu Drawer Component */}
      <MobileMenu
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
      />
    </>
  );
}
