import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "توريد البن بالجملة للكافيهات والمطاعم",
  description:
    "حلول توريد البن المحمّص طازجاً بالجملة للكافيهات والمطاعم في مدينة السادات ومصر من محمصة Doctor's Coffee بثبات تحميص عالٍ.",
  alternates: {
    canonical: "/wholesale",
  },
  openGraph: {
    title: "توريد البن بالجملة للكافيهات والمطاعم | Doctor's Coffee",
    description:
      "توريد بن مختص محمّص طازجاً للكافيهات والمطاعم من محمصة Doctor's Coffee في تروفال مول، مدينة السادات.",
    url: "/wholesale",
    locale: "ar_EG",
    type: "website",
  },
};

export default function WholesaleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
