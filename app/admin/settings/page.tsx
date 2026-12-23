// ==============================================================================
// DR's Coffee — Admin Settings & Permissions Overview
// File: app/admin/settings/page.tsx
// Displays current authenticated admin role, RBAC matrix, and live system
// readiness checks (without exposing any secrets).
// ==============================================================================

import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getCurrentAdmin } from "@/lib/security/auth";
import { isPushConfigured } from "@/lib/push/config";
import { TECH_SUPPORT } from "@/lib/constants/support";
import AdminShell from "@/components/admin/AdminShell";

export const instant = false;

const ROLE_INFO = [
  {
    role: "super_admin",
    label: "المدير العام (Super Admin)",
    permissions: "صلاحية كاملة على الطلبات، المنتجات، العملاء، الإشعارات، الحملات، العروض، والتحليلات.",
  },
  {
    role: "store_manager",
    label: "مدير المتجر (Store Manager)",
    permissions: "إدارة الطلبات، المنتجات، العملاء، الإشعارات، الحملات، العروض، وتقارير الأداء.",
  },
  {
    role: "branch_tablet",
    label: "تابلت الفرع (Branch Tablet)",
    permissions: "متابعة وتحديث الطلبات وإدارة المنتجات فقط (محظور من بيانات العملاء والحملات والإشعارات).",
  },
];

export default async function AdminSettingsPage() {
  await connection();
  const adminUser = await getCurrentAdmin();
  if (!adminUser) {
    redirect("/admin/login");
  }

  const pushReady = isPushConfigured();
  const dbReady = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  return (
    <AdminShell
      title="الإعدادات والصلاحيات"
      subtitle="معلومات الحساب الإداري الحالي، مصفوفة الصلاحيات، وجاهزية خدمات النظام."
    >
      <div className="space-y-6">
        {/* Current Admin Account */}
        <section className="p-6 rounded-2xl bg-white border border-[#D8C1A7] space-y-3">
          <h2 className="text-base font-extrabold text-[#2D1D13]">الحساب الإداري الحالي</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#D8C1A7]/70">
              <span className="text-xs text-[#594536] block">البريد الإلكتروني</span>
              <strong className="text-[#2D1D13] font-mono text-xs" dir="ltr">
                {adminUser.email || "—"}
              </strong>
            </div>
            <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#D8C1A7]/70">
              <span className="text-xs text-[#594536] block">الدور الوظيفي</span>
              <strong className="text-[#765333]">
                {adminUser.role === "super_admin"
                  ? "المدير العام"
                  : adminUser.role === "store_manager"
                  ? "مدير المتجر"
                  : "تابلت الفرع"}
              </strong>
            </div>
            <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#D8C1A7]/70">
              <span className="text-xs text-[#594536] block">حالة الحساب</span>
              <strong className="text-emerald-800">نشط ومفعّل</strong>
            </div>
          </div>
        </section>

        {/* System Readiness */}
        <section className="p-6 rounded-2xl bg-white border border-[#D8C1A7] space-y-3">
          <h2 className="text-base font-extrabold text-[#2D1D13]">جاهزية خدمات النظام</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
            <div className="p-4 rounded-xl bg-[#FAF6F0] border border-[#D8C1A7]/70 flex items-center justify-between gap-2">
              <div>
                <p className="font-bold text-[#2D1D13]">قاعدة البيانات (Supabase)</p>
                <p className="text-xs text-[#594536]">اتصال الخادم والـ Service Role</p>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold ${
                  dbReady ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"
                }`}
              >
                {dbReady ? "متصل" : "غير مضبوط"}
              </span>
            </div>
            <div className="p-4 rounded-xl bg-[#FAF6F0] border border-[#D8C1A7]/70 flex items-center justify-between gap-2">
              <div>
                <p className="font-bold text-[#2D1D13]">إشعارات الويب (VAPID)</p>
                <p className="text-xs text-[#594536]">مفاتيح التوقيع والتشفير للإشعارات</p>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold ${
                  pushReady ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"
                }`}
              >
                {pushReady ? "مفعّل" : "غير مضبوط"}
              </span>
            </div>
          </div>
        </section>

        {/* Role Permissions Matrix */}
        <section className="p-6 rounded-2xl bg-white border border-[#D8C1A7] space-y-3">
          <h2 className="text-base font-extrabold text-[#2D1D13]">الأدوار والصلاحيات (RBAC)</h2>
          <div className="divide-y divide-[#F5E8DA]">
            {ROLE_INFO.map((r) => (
              <div key={r.role} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <p className="text-sm font-bold text-[#2D1D13]">{r.label}</p>
                <p className="text-xs text-[#594536] sm:max-w-lg">{r.permissions}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Support */}
        <section className="p-5 rounded-2xl bg-[#F5E8DA]/60 border border-[#D8C1A7] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-[#2D1D13]">{TECH_SUPPORT.displayNameAr}</p>
            <p className="text-xs text-[#594536]">
              لإضافة مسؤول جديد أو تعديل الصلاحيات أو إعدادات البيئة، تواصل مع الدعم الفني.
            </p>
          </div>
          <a
            href={TECH_SUPPORT.getWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-xl bg-[#2D1D13] hover:bg-[#765333] text-[#FAF6F0] text-xs font-bold transition-colors"
          >
            {TECH_SUPPORT.ctaLabelAr}
          </a>
        </section>
      </div>
    </AdminShell>
  );
}
