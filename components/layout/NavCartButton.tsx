"use client";

import React from "react";
import { useCart } from "@/lib/context/CartContext";

interface NavCartButtonProps {
  count?: number;
  className?: string;
}

export function NavCartButton({ count, className = "" }: NavCartButtonProps) {
  const { totalCount, openDrawer, isHydrated } = useCart();

  const displayCount = count !== undefined ? count : (isHydrated ? totalCount : 0);

  return (
    <button
      type="button"
      onClick={openDrawer}
      data-testid="nav-cart-btn"
      className={`group relative inline-flex items-center gap-2 px-3.5 py-1.5 md:px-4 md:py-2 rounded-full border border-[#B99A79]/40 bg-white/10 text-[#FAF6F0] hover:bg-white/20 hover:border-[#D8C1A7] hover:text-[#D8C1A7] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B99A79] active:scale-95 cursor-pointer ${className}`}
      aria-label={`سلة المشتريات (${displayCount} عنصر)`}
      title="سلة المشتريات"
    >
      {/* Shopping Bag Icon with explicit stroke color */}
      <svg
        className="w-4 h-4 md:w-[18px] md:h-[18px] stroke-current transition-transform duration-200 group-hover:scale-105"
        viewBox="0 0 24 24"
        fill="none"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
        <line x1="3" y1="6" x2="21" y2="6" />
        <path d="M16 10a4 4 0 01-8 0" />
      </svg>

      {/* Cart Counter Badge - High Contrast Sand with Deep Espresso text */}
      <span
        data-testid="nav-cart-count"
        className="flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-bold rounded-full bg-[#D8C1A7] text-[#2D1D13] shadow-sm transition-transform duration-200 group-hover:scale-110"
        aria-hidden="true"
      >
        {displayCount}
      </span>
    </button>
  );
}
