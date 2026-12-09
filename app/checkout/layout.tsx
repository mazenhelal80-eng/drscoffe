import type { Metadata } from "next";
import { NOINDEX_ROBOTS } from "@/lib/constants/seo";

export const metadata: Metadata = {
  title: "إتمام الطلب",
  robots: NOINDEX_ROBOTS,
};

export default function CheckoutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
