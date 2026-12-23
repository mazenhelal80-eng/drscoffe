import type { Metadata } from "next";
import { NOINDEX_ROBOTS } from "@/lib/constants/seo";

export const metadata: Metadata = {
  title: "سجّل واحصل على خصم ترحيبي 15%",
  description: "سجّل بياناتك في Doctor's Coffee واحصل على كوبون خصم ترحيبي 15% صالح لمدة 30 يوماً.",
  robots: NOINDEX_ROBOTS,
};

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
