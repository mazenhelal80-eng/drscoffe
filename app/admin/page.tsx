// ==============================================================================
// DR's Coffee — Operational Admin Home (Focused & Actionable)
// File: app/admin/page.tsx
// Shows ONLY operational items that require attention or daily action.
// No decorative KPI walls, no redundant module cards, no "coming soon" noise.
// ==============================================================================

import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getCurrentAdmin } from "@/lib/security/auth";
import { getAdminClient } from "@/lib/supabase/admin";
import AdminShell from "@/components/admin/AdminShell";

export const instant = false;

interface PendingOrderItem {
  id: string;
  order_number: string;
  customer_name_snapshot: string;
  status: string;
  subtotal: number;
  created_at: string;
}

const ORDER_STATUS_AR: Record<string, string> = {
  pending_review: "بانتظار المراجعة",
  awaiting_whatsapp_confirmation: "بانتظار تأكيد واتساب",
  confirmed: "مؤكد",
  preparing: "قيد التجهيز",
};

export default async function AdminDashboardPage() {
  await connection();
  const adminUser = await getCurrentAdmin();
  if (!adminUser) {
    redirect("/admin/login");
  }

  const canManageGrowth =
    adminUser.role === "super_admin" || adminUser.role === "store_manager";

  let pendingOrdersCount = 0;
  let activePushCustomers = 0;
  let activePushDevices = 0;
  let registeredCustomers = 0;
  let productsCount = 0;
  let pendingOrders: PendingOrderItem[] = [];

  try {
    const db = getAdminClient();

    const [pendingRes, recentPendingRes, prodRes] = await Promise.all([
      db
        .from("orders")
        .select("id", { count: "exact", head: true })
        .in("status", ["pending_review", "awaiting_whatsapp_confirmation"]),
      db
        .from("orders")
        .select("id, order_number, customer_name_snapshot, status, subtotal, created_at")
        .in("status", ["pending_review", "awaiting_whatsapp_confirmation", "confirmed", "preparing"])
        .order("created_at", { ascending: false })
        .limit(6),
      db.from("products").select("id", { count: "exact", head: true }).eq("is_active", true),
    ]);

    pendingOrdersCount = pendingRes.count ?? 0;
    pendingOrders = (recentPendingRes.data || []) as PendingOrderItem[];
    productsCount = prodRes.count ?? 0;

    if (canManageGrowth) {
      const [regRes, pushSubsRes] = await Promise.all([
        db
          .from("customers")
          .select("id", { count: "exact", head: true })
          .is("deleted_at", null)
          .not("registered_at", "is", null),
        db
          .from("push_subscriptions")
          .select("customer_id")
          .eq("status", "active"),
      ]);
      registeredCustomers = regRes.count ?? 0;
      const activeSubs = pushSubsRes.data || [];
      activePushDevices = activeSubs.length;
      activePushCustomers = new Set(activeSubs.map((s) => s.customer_id)).size;
    }
  } catch {
    // Graceful fallback if DB is temporarily unreachable
  }

  return (
    <AdminShell
      title="الرئيسية"
      subtitle="ملخص تشغيلي سريع لما يحتاج متابعة أو إجراء اليوم."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/orders"
            className="px-4 py-2 rounded-xl bg-[#2D1D13] hover:bg-[#765333] text-[#FAF6F0] text-xs sm:text-sm font-bold transition-colors"
          >
            متابعة الطلبات
          </Link>
          {canManageGrowth && (
            <Link
              href="/admin/notifications"
              className="px-4 py-2 rounded-xl bg-[#F5E8DA] hover:bg-[#D8C1A7] text-[#2D1D13] border border-[#D8C1A7] text-xs sm:text-sm font-bold transition-colors"
            >
              إرسال إشعار
            </Link>
          )}
        </div>
      }
    >
      <div className="space-y-8">
        {/* Focused Operational Action Strip (Max 4 meaningful metrics) */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            href="/admin/orders"
            className="p-5 rounded-2xl bg-white border border-[#D8C1A7] hover:border-[#765333] transition-colors space-y-1.5 block"
          >
            <p className="text-xs font-bold text-[#594536]">طلبات بانتظار التأكيد</p>
            <p className="text-3xl font-black text-[#2D1D13]">{pendingOrdersCount}</p>
            <p className="text-xs font-semibold text-[#765333]">فتح قائمة الطلبات ←</p>
          </Link>

          {canManageGrowth && (
            <Link
              href="/admin/notifications"
              className="p-5 rounded-2xl bg-white border border-[#D8C1A7] hover:border-[#765333] transition-colors space-y-1.5 block"
            >
              <p className="text-xs font-bold text-[#594536]">مشتركو الإشعارات النشطون</p>
              <p className="text-3xl font-black text-[#2D1D13]">{activePushCustomers}</p>
              <p className="text-xs font-semibold text-[#765333]">
                {activePushDevices} جهاز نشط • إدارة الإشعارات ←
              </p>
            </Link>
          )}

          {canManageGrowth && (
            <Link
              href="/admin/customers?filter=registered"
              className="p-5 rounded-2xl bg-white border border-[#D8C1A7] hover:border-[#765333] transition-colors space-y-1.5 block"
            >
              <p className="text-xs font-bold text-[#594536]">العملاء المسجلون</p>
              <p className="text-3xl font-black text-[#2D1D13]">{registeredCustomers}</p>
              <p className="text-xs font-semibold text-[#765333]">عرض سجل العملاء ←</p>
            </Link>
          )}

          <Link
            href="/admin/products"
            className="p-5 rounded-2xl bg-white border border-[#D8C1A7] hover:border-[#765333] transition-colors space-y-1.5 block"
          >
            <p className="text-xs font-bold text-[#594536]">المنتجات النشطة</p>
            <p className="text-3xl font-black text-[#2D1D13]">{productsCount}</p>
            <p className="text-xs font-semibold text-[#765333]">إدارة المنتجات والتصنيفات ←</p>
          </Link>
        </section>

        {/* Active Orders Needing Attention */}
        <section className="rounded-2xl bg-white border border-[#D8C1A7] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#F5E8DA] flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-[#2D1D13]">الطلبات المفتوحة حالياً</h2>
              <p className="text-xs text-[#594536]">أحدث الطلبات التي تحتاج تأكيداً أو تجهيزاً.</p>
            </div>
            <Link href="/admin/orders" className="text-xs font-bold text-[#765333] hover:underline">
              عرض كل الطلبات ←
            </Link>
          </div>

          {pendingOrders.length === 0 ? (
            <div className="p-10 text-center space-y-1.5">
              <p className="text-sm font-bold text-[#2D1D13]">لا توجد طلبات معلّقة حالياً</p>
              <p className="text-xs text-[#594536]">
                كل الطلبات الحالية تمت معالجتها. ستظهر الطلبات الجديدة هنا تلقائياً.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs sm:text-sm min-w-[540px]">
                <thead className="bg-[#F5E8DA]/60 text-[#2D1D13] text-xs font-bold">
                  <tr>
                    <th className="px-4 py-3">رقم الطلب</th>
                    <th className="px-4 py-3">العميل</th>
                    <th className="px-4 py-3">الحالة</th>
                    <th className="px-4 py-3">الإجمالي</th>
                    <th className="px-4 py-3">إجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5E8DA]">
                  {pendingOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-[#FAF6F0]/70">
                      <td className="px-4 py-3 font-mono font-bold text-[#2D1D13]" dir="ltr">
                        {o.order_number}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#2D1D13]">
                        {o.customer_name_snapshot}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F5E8DA] text-[#765333]">
                          {ORDER_STATUS_AR[o.status] || o.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-bold text-[#2D1D13]">{o.subtotal} ج.م</td>
                      <td className="px-4 py-3">
                        <Link
                          href="/admin/orders"
                          className="text-xs font-bold text-[#765333] hover:underline"
                        >
                          متابعة ←
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Quick Operational Shortcuts */}
        {canManageGrowth && (
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link
              href="/admin/campaigns?new=1"
              className="p-4 rounded-2xl bg-white border border-[#D8C1A7] hover:border-[#765333] transition-colors block"
            >
              <p className="text-sm font-extrabold text-[#2D1D13]">إنشاء حملة إشعارات</p>
              <p className="text-xs text-[#594536] mt-1">
                استهداف شريحة محددة من العملاء وجدولة الإرسال بتوقيت القاهرة.
              </p>
            </Link>
            <Link
              href="/admin/discounts"
              className="p-4 rounded-2xl bg-white border border-[#D8C1A7] hover:border-[#765333] transition-colors block"
            >
              <p className="text-sm font-extrabold text-[#2D1D13]">إدارة العروض والكوبونات</p>
              <p className="text-xs text-[#594536] mt-1">
                التحكم في العروض التلقائية ومتابعة كوبونات الترحيب 15%.
              </p>
            </Link>
            <Link
              href="/admin/growth"
              className="p-4 rounded-2xl bg-white border border-[#D8C1A7] hover:border-[#765333] transition-colors block"
            >
              <p className="text-sm font-extrabold text-[#2D1D13]">مراجعة تقارير الأداء</p>
              <p className="text-xs text-[#594536] mt-1">
                الزوار الفريدون، معدل التحويل، الإيرادات، ونتائج الحملات.
              </p>
            </Link>
          </section>
        )}
      </div>
    </AdminShell>
  );
}
