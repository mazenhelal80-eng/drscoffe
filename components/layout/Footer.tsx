import React from "react";
import Link from "next/link";
import Image from "next/image";
import { MAIN_NAV_ITEMS, COFFEE_CATEGORIES, BRAND_INFO } from "@/lib/constants/navigation";
import { DEVELOPER_CREDIT } from "@/lib/constants/support";

export function Footer() {
  return (
    <footer
      id="site-footer"
      role="contentinfo"
      className="bg-[#2D1D13] text-[#FAF6F0] border-t border-[#B99A79]/25 pt-16 pb-10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
        {/* Main 4-Column Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1.3fr] gap-10 md:gap-8 mb-12">
          
          {/* Column 1: Brand Identity & Verified Socials */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center">
              <Link
                href="/"
                className="inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B99A79] rounded-md group"
                aria-label="DR's Coffee — الصفحة الرئيسية"
              >
                <Image
                  src="/brand/logo-light.png"
                  alt="شعار DR's Coffee"
                  width={130}
                  height={48}
                  className="h-11 w-auto object-contain transition-transform duration-200 group-hover:scale-105"
                />
                <span className="font-editorial text-xl font-bold tracking-wide text-[#FAF6F0] group-hover:text-[#D8C1A7] transition-colors">
                  DR&apos;s Coffee
                </span>
              </Link>
            </div>

            <p className="text-base text-[#D8C1A7] font-semibold leading-relaxed">
              {BRAND_INFO.tagline}
            </p>

            <p className="text-sm text-[#FAF6F0]/85 leading-relaxed max-w-sm">
              {BRAND_INFO.description}
            </p>

            {/* Verified Social Media Channels */}
            <div className="mt-2">
              <div
                className="flex items-center gap-3"
                role="group"
                aria-label="قنوات التواصل الاجتماعي"
              >
                {/* Official WhatsApp (Verified Link) */}
                <a
                  href={BRAND_INFO.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/10 border border-[#B99A79]/40 text-[#FAF6F0] hover:bg-[#25D366] hover:border-[#25D366] hover:text-white transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366]"
                  aria-label={`محادثة واتساب الرسمية (${BRAND_INFO.phoneFormatted})`}
                  title={`محادثة واتساب الرسمية (${BRAND_INFO.phoneFormatted})`}
                >
                  <svg
                    className="w-4.5 h-4.5 fill-current"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
                  </svg>
                </a>

                {/* Facebook Placeholder */}
                <span
                  className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/5 border border-white/10 text-[#FAF6F0]/40 cursor-not-allowed"
                  title="صفحة الفيسبوك — قريباً"
                  aria-label="فيسبوك (قريباً)"
                  role="img"
                >
                  <svg
                    className="w-4.5 h-4.5 fill-current"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                  </svg>
                </span>

                {/* Instagram Placeholder */}
                <span
                  className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/5 border border-white/10 text-[#FAF6F0]/40 cursor-not-allowed"
                  title="حساب إنستغرام — قريباً"
                  aria-label="إنستغرام (قريباً)"
                  role="img"
                >
                  <svg
                    className="w-4.5 h-4.5 fill-current"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                  </svg>
                </span>
              </div>
            </div>
          </div>

          {/* Column 2: Quick Links (أقسام الموقع) */}
          <div>
            <h3 className="text-sm font-bold text-[#FAF6F0] mb-4 tracking-wide">
              أقسام الموقع
            </h3>
            <ul className="flex flex-col gap-2.5 p-0 m-0 list-none">
              {MAIN_NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    prefetch={item.href === "/" ? undefined : false}
                    className="text-sm text-[#D8C1A7] hover:text-[#FAF6F0] transition-colors duration-150 inline-block focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B99A79] rounded-sm"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Coffee Categories (أصناف القهوة) */}
          <div>
            <h3 className="text-sm font-bold text-[#FAF6F0] mb-4 tracking-wide">
              أصناف القهوة
            </h3>
            <ul className="flex flex-col gap-2.5 p-0 m-0 list-none">
              {COFFEE_CATEGORIES.map((cat, idx) => (
                <li key={idx}>
                  <Link
                    href={cat.href}
                    prefetch={false}
                    className="text-sm text-[#D8C1A7] hover:text-[#FAF6F0] transition-colors duration-150 inline-block focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B99A79] rounded-sm"
                  >
                    {cat.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Contact & Location (تواصل معنا وموقعنا) */}
          <div>
            <h3 className="text-sm font-bold text-[#FAF6F0] mb-4 tracking-wide">
              تواصل معنا
            </h3>
            <ul className="flex flex-col gap-3 p-0 m-0 list-none text-sm text-[#D8C1A7]">
              <li>
                <a
                  href={BRAND_INFO.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#FAF6F0] transition-colors duration-150 inline-flex items-start gap-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B99A79] rounded-sm"
                >
                  <svg
                    className="w-4 h-4 shrink-0 mt-0.5 text-[#D8C1A7]"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  <span>{BRAND_INFO.location}</span>
                </a>
              </li>

              <li className="flex items-start gap-2">
                <svg
                  className="w-4 h-4 shrink-0 mt-0.5 text-[#D8C1A7]"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <rect x="1" y="6" width="15" height="13" rx="2" />
                  <path d="M16 8h4l3 3v6h-7V8z" />
                  <circle cx="5.5" cy="18.5" r="2.5" />
                  <circle cx="18.5" cy="18.5" r="2.5" />
                </svg>
                <span>{BRAND_INFO.deliveryNote}</span>
              </li>

              <li>
                <a
                  href={BRAND_INFO.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#FAF6F0] transition-colors duration-150 inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B99A79] rounded-sm"
                >
                  <svg
                    className="w-4 h-4 shrink-0 text-[#D8C1A7] fill-current"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
                  </svg>
                  <span>خدمة العملاء: {BRAND_INFO.phoneFormatted}</span>
                </a>
              </li>

              <li className="flex items-start gap-2 text-[#FAF6F0]/75 text-xs">
                <svg
                  className="w-4 h-4 shrink-0 mt-0.5 text-[#D8C1A7]"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                <span>{BRAND_INFO.operatingHours}</span>
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom Bar: Copyright & Subtle Developer Credit */}
        <div className="border-t border-[#FAF6F0]/15 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#D8C1A7]">
          <p className="text-center sm:text-right">
            &copy; {BRAND_INFO.copyrightYear} {BRAND_INFO.name}. جميع الحقوق محفوظة.
          </p>
          <p
            data-testid="site-developer-credit"
            className="font-editorial tracking-wide text-center sm:text-left text-[#B99A79] flex items-center gap-2"
            dir="ltr"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#B99A79]/70" aria-hidden="true" />
            <span>{DEVELOPER_CREDIT.fullCredit}</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
