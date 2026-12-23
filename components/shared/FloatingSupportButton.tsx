"use client";

import { usePathname } from "next/navigation";
import { useCart } from "@/lib/context/CartContext";

const STORE_WHATSAPP_NUMBER = "201038314642";
const STORE_WHATSAPP_LOCAL = "01038314642";
const STORE_WHATSAPP_MESSAGE =
  "أهلًا Doctor’s Coffee، عندي استفسار بخصوص المنتجات والطلبات ☕";

const STORE_WHATSAPP_URL = `https://wa.me/${STORE_WHATSAPP_NUMBER}?text=${encodeURIComponent(
  STORE_WHATSAPP_MESSAGE
)}`;

export function FloatingSupportButton() {
  const pathname = usePathname();
  const { isDrawerOpen } = useCart();

  // Never cover the open Cart Drawer
  if (isDrawerOpen) return null;

  const isCheckoutOrCart = Boolean(
    pathname && (pathname.startsWith("/checkout") || pathname.startsWith("/cart"))
  );

  return (
    <a
      href={STORE_WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      data-testid="floating-support-btn"
      aria-label={`تواصل مع Doctor's Coffee عبر واتساب (${STORE_WHATSAPP_LOCAL})`}
      title={`تواصل عبر واتساب (${STORE_WHATSAPP_LOCAL})`}
      className={`group fixed left-4 sm:left-6 z-30 inline-flex items-center gap-0 md:hover:gap-2.5 h-12 min-w-12 px-3 rounded-full bg-[#2D1D13] hover:bg-[#765333] text-[#FAF6F0] border border-[#B99A79]/65 shadow-[0_8px_24px_rgba(45,29,19,0.32)] hover:shadow-[0_12px_30px_rgba(45,29,19,0.42)] active:scale-95 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B99A79] focus-visible:ring-offset-2 ${
        isCheckoutOrCart ? "bottom-24 sm:bottom-6" : "bottom-5 sm:bottom-6"
      }`}
    >
      {/* Recognizable WhatsApp Icon */}
      <span className="flex items-center justify-center w-6 h-6 shrink-0 text-[#25D366] group-hover:text-[#FAF6F0] transition-colors">
        <svg
          className="w-5 h-5 fill-current"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.359 5l-1.422 5.188 5.313-1.391c1.469.797 3.125 1.219 4.719 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.828 14.125c-.25.703-1.422 1.344-1.969 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1-.328-1.719-.641-3.031-1.313-5-4.375-5.156-4.578-.156-.203-1.234-1.641-1.234-3.125 0-1.484.781-2.219 1.063-2.516.281-.297.609-.375.813-.375.203 0 .406.016.594.016.188 0 .438-.078.688.531.25.609.859 2.094.938 2.25.078.156.125.344.031.547-.094.203-.156.328-.313.5-.156.172-.328.391-.469.516-.156.141-.328.297-.141.625.188.328.844 1.391 1.813 2.25 1.25 1.109 2.297 1.453 2.625 1.609.328.156.516.125.719-.094.203-.219.859-1 1.094-1.344.234-.344.469-.297.781-.172.313.125 2 .938 2.344 1.109.344.172.578.266.656.406.078.141.078.828-.172 1.531z" />
        </svg>
      </span>

      {/* Desktop Hover Reveal Label */}
      <span className="hidden md:inline-block max-w-0 overflow-hidden whitespace-nowrap text-xs font-bold text-[#FAF6F0] opacity-0 group-hover:max-w-[120px] group-hover:opacity-100 group-focus-visible:max-w-[120px] group-focus-visible:opacity-100 transition-all duration-200">
        تواصل واتساب
      </span>
    </a>
  );
}
