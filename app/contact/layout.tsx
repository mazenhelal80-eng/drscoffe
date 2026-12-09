import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildLocalBusinessJsonLd } from "@/lib/constants/seo";

export const metadata: Metadata = {
  title: "تواصل معنا وعنوان الفرع — تروفال مول، مدينة السادات",
  description:
    "تواصل مع Doctor's Coffee (دكتورز كوفي) في تروفال مول بمدينة السادات عبر الهاتف أو واتساب 01038314642 أو زرنا مباشرة في الفرع.",
  alternates: {
    canonical: "/contact",
  },
  openGraph: {
    title: "تواصل معنا وعنوان الفرع | Doctor's Coffee",
    description:
      "فرع Doctor's Coffee في تروفال مول، مدينة السادات — تواصل عبر واتساب أو الهاتف 01038314642.",
    url: "/contact",
    locale: "ar_EG",
    type: "website",
  },
};

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <JsonLd data={buildLocalBusinessJsonLd()} />
      {children}
    </>
  );
}
