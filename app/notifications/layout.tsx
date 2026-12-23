import type { Metadata } from "next";
import { NOINDEX_ROBOTS } from "@/lib/constants/seo";

export const metadata: Metadata = {
  title: "إعدادات الإشعارات",
  description: "إدارة إشعارات العروض والتحديثات الخاصة بحسابك في Doctor's Coffee.",
  robots: NOINDEX_ROBOTS,
};

export default function NotificationsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
