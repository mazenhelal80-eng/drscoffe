// ==============================================================================
// DR's Coffee — Admin Customer Detail API (Authorized Full Profile View)
// File: app/api/admin/customers/[id]/route.ts
// Restricted to super_admin and store_manager.
// ==============================================================================

import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/security/auth";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    try {
      await requireAdmin(["super_admin", "store_manager"]);
    } catch {
      return NextResponse.json(
        { error: "FORBIDDEN", message: "عرض تفاصيل العميل متاح للمدير العام ومدير المتجر فقط." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const adminClient = getAdminClient();

    const { data: customer, error } = await adminClient
      .from("customers")
      .select(
        "id, full_name, phone, default_address, registered_at, registration_source, marketing_consent, marketing_consent_at, consent_version, phone_verified_at, created_at, updated_at"
      )
      .eq("id", id)
      .maybeSingle();

    if (error || !customer) {
      return NextResponse.json(
        { error: "NOT_FOUND", message: "العميل غير موجود." },
        { status: 404 }
      );
    }

    const [couponsRes, ordersRes, pushRes] = await Promise.all([
      adminClient
        .from("coupons")
        .select(
          "id, code, kind, discount_type, discount_value, status, issued_at, expires_at, reserved_order_id, redeemed_order_id, redeemed_at"
        )
        .eq("customer_id", id)
        .order("issued_at", { ascending: false }),
      adminClient
        .from("orders")
        .select("id, order_number, status, payment_status, subtotal, discount_total, coupon_code_snapshot, total, created_at")
        .eq("customer_id", id)
        .order("created_at", { ascending: false })
        .limit(25),
      adminClient
        .from("push_subscriptions")
        .select("id, platform, browser, device_label, status, last_success_at, created_at")
        .eq("customer_id", id)
        .order("updated_at", { ascending: false })
        .limit(10),
    ]);

    return NextResponse.json({
      success: true,
      customer,
      coupons: couponsRes.data || [],
      orders: ordersRes.data || [],
      pushDevices: pushRes.data || [],
    });
  } catch (err) {
    console.error("Admin customer detail error:", err);
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "حدث خطأ غير متوقع." },
      { status: 500 }
    );
  }
}
