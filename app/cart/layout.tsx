import type { Metadata } from "next";
import { NOINDEX_ROBOTS } from "@/lib/constants/seo";

export const metadata: Metadata = {
  title: "عربة التسوق",
  robots: NOINDEX_ROBOTS,
};

export default function CartLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
