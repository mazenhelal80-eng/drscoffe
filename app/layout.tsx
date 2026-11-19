import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CartProvider } from "@/lib/context/CartContext";
import { CartDrawer } from "@/components/cart/CartDrawer";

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
  metadataBase: new URL("https://drscoffee.eg"),
  title: {
    default: "DR's Coffee — دكتورز كوفي | محمصة وقهوة مختصة في مدينة السادات",
    template: "%s | DR's Coffee",
  },
  description: "محمصة وقهوة مختصة في مدينة السادات — حبوب بن مختصة ومعايير تحميص احترافية في ترافال مول.",
  keywords: ["قهوة", "بن", "محمصة", "السادات", "مدينة السادات", "دكتورز كوفي", "DR's Coffee", "إسبريسو", "قهوة مختصة"],
  authors: [{ name: "DR's Coffee" }],
  openGraph: {
    type: "website",
    locale: "ar_EG",
    url: "https://drscoffee.eg",
    title: "DR's Coffee — دكتورز كوفي | قهوة في السادات يعني DR's Coffee",
    description: "محمصة وقهوة مختصة في مدينة السادات — حبوب بن مختصة ومعايير تحميص احترافية.",
    siteName: "DR's Coffee",
    images: [
      {
        url: "/images/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "DR's Coffee — مدينة السادات",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "DR's Coffee — دكتورز كوفي",
    description: "قهوة في السادات يعني DR's Coffee — محمصة وحبوب بن مختصة.",
    images: ["/images/og-image.jpg"],
  },
  alternates: {
    canonical: "https://drscoffee.eg",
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
      <body className="min-h-full flex flex-col font-arabic bg-bg-primary text-text-primary selection:bg-[#F5E8DA] selection:text-[#2D1D13]">
        <CartProvider>
          <Navbar />
          <main className="flex-1 pt-14 md:pt-16">
            {children}
          </main>
          <Footer />
          <CartDrawer />
        </CartProvider>
      </body>
    </html>
  );
}
