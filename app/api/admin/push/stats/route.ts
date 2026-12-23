// ==============================================================================
// DR's Coffee — Admin Push Notification Operations & Stats API
// File: app/api/admin/push/stats/route.ts
// Restricted to super_admin and store_manager (blocks branch_tablet).
// Never exposes subscription endpoints, p256dh, or auth keys.
// ==============================================================================

import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/security/auth";
import { isPushConfigured } from "@/lib/push/config";
import { getStoredErrorMeta } from "@/lib/push/errors";
import { maskPhone } from "@/lib/validation/customer";

export async function GET() {
  try {
    try {
      await requireAdmin(["super_admin", "store_manager"]);
    } catch {
      return NextResponse.json(
        { error: "FORBIDDEN", message: "إدارة الإشعارات متاحة للمدير العام ومدير المتجر فقط." },
        { status: 403 }
      );
    }

    const configured = isPushConfigured();
    const adminClient = getAdminClient();

    const { data: statsData, error: statsErr } = await adminClient.rpc("get_push_admin_stats_v1");

    if (statsErr) {
      return NextResponse.json({
        success: true,
        configured,
        schemaReady: false,
        stats: {
          subscriptions: {
            customersWithPush: 0,
            activeSubscriptions: 0,
            totalDevices: 0,
            invalidSubscriptions: 0,
          },
          deliveries: {
            queued: 0,
            attempted: 0,
            accepted: 0,
            failed: 0,
            clicked: 0,
            closed: 0,
          },
        },
        subscribedCustomers: [],
        recentNotifications: [],
      });
    }

    const [activeSubsRes, recentNotifsRes] = await Promise.all([
      adminClient
        .from("push_subscriptions")
        .select("customer_id, platform, browser")
        .eq("status", "active")
        .order("updated_at", { ascending: false })
        .limit(200),
      adminClient
        .from("notifications")
        .select(
          "id, notification_type, title, target_url, status, total_targets, accepted_count, failed_count, created_at"
        )
        .order("created_at", { ascending: false })
        .limit(15),
    ]);

    const deviceCountByCustomer = new Map<string, number>();
    for (const s of activeSubsRes.data || []) {
      deviceCountByCustomer.set(
        s.customer_id,
        (deviceCountByCustomer.get(s.customer_id) ?? 0) + 1
      );
    }

    const customerIds = Array.from(deviceCountByCustomer.keys()).slice(0, 50);
    let subscribedCustomers: Array<{
      id: string;
      fullName: string;
      maskedPhone: string;
      activeDevices: number;
    }> = [];

    if (customerIds.length > 0) {
      const { data: custs } = await adminClient
        .from("customers")
        .select("id, full_name, phone")
        .in("id", customerIds);

      subscribedCustomers = (custs || []).map((c) => ({
        id: c.id,
        fullName: c.full_name,
        maskedPhone: maskPhone(c.phone),
        activeDevices: deviceCountByCustomer.get(c.id) ?? 0,
      }));
    }

    const recentNotifs = recentNotifsRes.data || [];
    const notifIds = recentNotifs.map((n) => n.id);
    const deliveriesByNotif = new Map<
      string,
      Array<{
        id: string;
        status: string;
        httpStatus: number | null;
        errorCategory: string | null;
        arabicExplanation: string | null;
        retryable: boolean;
      }>
    >();

    if (notifIds.length > 0) {
      const { data: delRows } = await adminClient
        .from("notification_deliveries")
        .select("id, notification_id, status, http_status, error_code")
        .in("notification_id", notifIds)
        .order("created_at", { ascending: false })
        .limit(100);

      for (const d of delRows || []) {
        const list = deliveriesByNotif.get(d.notification_id) || [];
        const meta = d.status === "failed" ? getStoredErrorMeta(d.error_code) : null;
        list.push({
          id: d.id,
          status: d.status,
          httpStatus: d.http_status,
          errorCategory: meta ? meta.category : null,
          arabicExplanation: meta ? meta.arabicExplanation : null,
          retryable: meta ? meta.retryable : false,
        });
        deliveriesByNotif.set(d.notification_id, list);
      }
    }

    const enrichedRecentNotifications = recentNotifs.map((n) => ({
      ...n,
      deliveries: deliveriesByNotif.get(n.id) || [],
    }));

    return NextResponse.json({
      success: true,
      configured,
      schemaReady: true,
      stats: statsData,
      subscribedCustomers,
      recipients: subscribedCustomers.map((c) => ({
        customerId: c.id,
        fullName: c.fullName,
        maskedPhone: c.maskedPhone,
        activeDevices: c.activeDevices,
      })),
      recentNotifications: enrichedRecentNotifications,
    });
  } catch (err) {
    console.error("Admin push stats error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "تعذّر تحميل إحصائيات الإشعارات." },
      { status: 500 }
    );
  }
}
