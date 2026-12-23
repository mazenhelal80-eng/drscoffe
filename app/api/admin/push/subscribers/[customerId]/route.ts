// ==============================================================================
// DR's Coffee — Admin Single Subscriber Devices & Notification History API
// File: app/api/admin/push/subscribers/[customerId]/route.ts
// Restricted to super_admin and store_manager.
// NEVER exposes subscription endpoints, p256dh, or auth secrets.
// ==============================================================================

import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/security/auth";
import { isStrictUuid, maskPhone } from "@/lib/validation/customer";
import { getStoredErrorMeta } from "@/lib/push/errors";

export async function GET(
  _request: Request,
  context: { params: Promise<{ customerId: string }> }
) {
  try {
    try {
      await requireAdmin(["super_admin", "store_manager"]);
    } catch {
      return NextResponse.json(
        { error: "FORBIDDEN", message: "عرض تفاصيل المشترك متاح للمدير العام ومدير المتجر فقط." },
        { status: 403 }
      );
    }

    const { customerId } = await context.params;
    if (!isStrictUuid(customerId)) {
      return NextResponse.json({ error: "INVALID_ID", message: "معرّف العميل غير صالح." }, { status: 400 });
    }

    const adminClient = getAdminClient();

    const [custRes, devicesRes, deliveriesRes] = await Promise.all([
      adminClient
        .from("customers")
        .select("id, full_name, phone, registered_at, marketing_consent, created_at")
        .eq("id", customerId)
        .is("deleted_at", null)
        .maybeSingle(),
      adminClient
        .from("push_subscriptions")
        .select(
          "id, platform, browser, device_label, status, failure_count, last_success_at, last_failure_at, last_failure_reason, revoked_at, created_at, updated_at"
        )
        .eq("customer_id", customerId)
        .order("updated_at", { ascending: false })
        .limit(50),
      adminClient
        .from("notification_deliveries")
        .select(
          "id, notification_id, subscription_id, status, http_status, error_code, attempted_at, accepted_at, clicked_at, closed_at, created_at"
        )
        .eq("customer_id", customerId)
        .order("created_at", { ascending: false })
        .limit(25),
    ]);

    if (custRes.error || !custRes.data) {
      return NextResponse.json({ error: "NOT_FOUND", message: "العميل غير موجود." }, { status: 404 });
    }

    const deliveryRows = deliveriesRes.data || [];
    const notifIds = Array.from(new Set(deliveryRows.map((d) => d.notification_id)));
    const notifMap = new Map<string, { title: string; target_url: string; notification_type: string }>();

    if (notifIds.length > 0) {
      const { data: notifs } = await adminClient
        .from("notifications")
        .select("id, title, target_url, notification_type")
        .in("id", notifIds);

      for (const n of notifs || []) {
        notifMap.set(n.id, n);
      }
    }

    const devices = (devicesRes.data || []).map((d) => {
      const failMeta = d.last_failure_reason ? getStoredErrorMeta(d.last_failure_reason) : null;
      return {
        id: d.id,
        platform: d.platform,
        browser: d.browser,
        deviceLabel: d.device_label,
        status: d.status,
        failureCount: d.failure_count,
        lastSuccessAt: d.last_success_at,
        lastFailureAt: d.last_failure_at,
        lastFailureCategory: failMeta?.category ?? null,
        lastFailureArabic: failMeta?.arabicExplanation ?? null,
        createdAt: d.created_at,
      };
    });

    const history = deliveryRows.map((d) => {
      const notif = notifMap.get(d.notification_id);
      const failMeta = d.status === "failed" ? getStoredErrorMeta(d.error_code) : null;
      return {
        deliveryId: d.id,
        notificationId: d.notification_id,
        subscriptionId: d.subscription_id,
        title: notif?.title ?? "إشعار",
        targetUrl: notif?.target_url ?? "/",
        notificationType: notif?.notification_type ?? "test",
        status: d.status,
        httpStatus: d.http_status,
        errorCategory: failMeta?.category ?? null,
        arabicExplanation: failMeta?.arabicExplanation ?? null,
        retryable: failMeta?.retryable ?? false,
        createdAt: d.created_at,
        acceptedAt: d.accepted_at,
        clickedAt: d.clicked_at,
      };
    });

    return NextResponse.json({
      success: true,
      customer: {
        id: custRes.data.id,
        fullName: custRes.data.full_name,
        maskedPhone: maskPhone(custRes.data.phone),
        registeredAt: custRes.data.registered_at,
        marketingConsent: Boolean(custRes.data.marketing_consent),
        createdAt: custRes.data.created_at,
      },
      devices,
      history,
    });
  } catch (err) {
    console.error("Admin push subscriber detail error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "حدث خطأ غير متوقع." },
      { status: 500 }
    );
  }
}
