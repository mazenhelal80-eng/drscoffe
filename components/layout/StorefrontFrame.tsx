"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { FloatingSupportButton } from "@/components/shared/FloatingSupportButton";
import { PwaInstallPrompt } from "@/components/pwa/PwaInstallPrompt";
import { GrowthTracker } from "@/components/growth/GrowthTracker";
import { WelcomeOfferPrompt } from "@/components/growth/WelcomeOfferPrompt";

export function StorefrontFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = Boolean(pathname && pathname.startsWith("/admin"));

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <>
      <GrowthTracker />
      <Navbar />
      <main className="flex-1 pt-14 md:pt-16">{children}</main>
      <Footer />
      <CartDrawer />
      <FloatingSupportButton />
      <PwaInstallPrompt />
      <WelcomeOfferPrompt />
    </>
  );
}
