import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CartProvider } from "@/lib/context/CartContext";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { FloatingSupportButton } from "@/components/shared/FloatingSupportButton";
import { PwaInstallPrompt } from "@/components/pwa/PwaInstallPrompt";
import { getMetadataBase, VERIFIED_BUSINESS } from "@/lib/constants/seo";

const ibmPlexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-ibm-arabic",
  display: "swap",
});

const cormorantGaramond = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#2D1D13",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: getMetadataBase(),
  title: {
    default: "Doctor's Coffee — دكتورز كوفي | محمصة وبن مختص في مدينة السادات",
    template: "%s | Doctor's Coffee",
  },
  description:
    "محمصة Doctor's Coffee (دكتورز كوفي) في تروفال مول، مدينة السادات — حبوب بن طازجة بأوزان تبدأ من 150g ومشروبات قهوة مختصة وتوصيل داخل مدينة السادات.",
  keywords: [
    "بن في مدينة السادات",
    "محلات بن في السادات",
    "قهوة في مدينة السادات",
    "شراء بن أونلاين في مصر",
    "أنواع البن ودرجات التحميص",
    "قهوة مختصة",
    "تروفال مول",
    "Doctor's Coffee",
    "DR's Coffee",
    "دكتورز كوفي",
  ],
  authors: [{ name: VERIFIED_BUSINESS.name }],
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Doctor's Coffee",
  },
  openGraph: {
    type: "website",
    locale: "ar_EG",
    title: "Doctor's Coffee — دكتورز كوفي | محمصة وقهوة مختصة في مدينة السادات",
    description:
      "محمصة Doctor's Coffee في تروفال مول، مدينة السادات — حبوب بن مختصة محمّصة طازجة ومشروبات قهوة ساخنة ومثلجة.",
    siteName: "Doctor's Coffee",
    images: [
      {
        url: VERIFIED_BUSINESS.ogImagePath,
        width: 1200,
        height: 630,
        alt: "Doctor's Coffee — Troval Mall, Sadat City",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Doctor's Coffee — دكتورز كوفي",
    description:
      "محمصة وقهوة مختصة في تروفال مول، مدينة السادات — حبوب بن طازجة ومشروبات قهوة مختصة.",
    images: [VERIFIED_BUSINESS.ogImagePath],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${ibmPlexArabic.variable} ${cormorantGaramond.variable} h-full antialiased`}
    >
      <head>
        <link
          rel="preload"
          as="video"
          href="/brand/hero-desktop-16x9.mp4"
          type="video/mp4"
          media="(min-width: 768px)"
        />
        <link
          rel="preload"
          as="video"
          href="/brand/hero-mobile-9x16.mp4"
          type="video/mp4"
          media="(max-width: 767px)"
        />
      </head>
      <body className="min-h-full flex flex-col font-arabic bg-bg-primary text-text-primary selection:bg-[#F5E8DA] selection:text-[#2D1D13]">
        <CartProvider>
          <Navbar />
          <main className="flex-1 pt-14 md:pt-16">
            {children}
          </main>
          <Footer />
          <CartDrawer />
          <FloatingSupportButton />
          <PwaInstallPrompt />
        </CartProvider>
      </body>
    </html>
  );
}
