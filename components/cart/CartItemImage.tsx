"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";

interface CartItemImageProps {
  src?: string | null;
  alt: string;
  sizes: string;
  className?: string;
}

export function CartItemImage({ src, alt, sizes, className = "object-cover" }: CartItemImageProps) {
  const normalizedSrc = src && src.trim().length > 0 ? src.trim() : "";
  const [failed, setFailed] = useState(!normalizedSrc);

  useEffect(() => {
    setFailed(!normalizedSrc);
  }, [normalizedSrc]);

  if (failed || !normalizedSrc) {
    return (
      <div
        className="w-full h-full flex items-center justify-center bg-[#F5E8DA] text-[#765333]/75"
        role="img"
        aria-label={alt}
      >
        <svg
          className="w-8 h-8"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          aria-hidden="true"
        >
          <path d="M18 8h1a4 4 0 010 8h-1" />
          <path d="M2 8h16v9a4 4 0 01-4 4H6a4 4 0 01-4-4V8z" />
          <line x1="6" y1="2" x2="6" y2="4" />
          <line x1="10" y1="2" x2="10" y2="4" />
          <line x1="14" y1="2" x2="14" y2="4" />
        </svg>
      </div>
    );
  }

  return (
    <Image
      src={normalizedSrc}
      alt={alt}
      fill
      sizes={sizes}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
