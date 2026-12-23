"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

export function GrowthTracker() {
  const pathname = usePathname();
  const lastTrackedPathRef = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname) return;
    if (pathname.startsWith("/admin") || pathname.startsWith("/api")) return;
    if (lastTrackedPathRef.current === pathname) return;
    lastTrackedPathRef.current = pathname;

    const referrer = typeof document !== "undefined" ? document.referrer : "";
    const payload = JSON.stringify({
      eventType: "page_view",
      path: pathname,
      referrer,
    });

    try {
      if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
        const blob = new Blob([payload], { type: "application/json" });
        navigator.sendBeacon("/api/analytics/event", blob);
      } else {
        void fetch("/api/analytics/event", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          keepalive: true,
        });
      }
    } catch {
      // Never break storefront rendering
    }
  }, [pathname]);

  return null;
}
