// ==============================================================================
// DR's Coffee — Admin Customers List API (Searchable, Paginated, Masked PII)
// File: app/api/admin/customers/route.ts
// Restricted to super_admin and store_manager. Phone numbers are masked in list view.
// ==============================================================================

import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/security/auth";
import { maskPhone } from "@/lib/validation/customer";

export async function GET(request: Request) {
  try {
    try {
      await requireAdmin(["super_admin", "store_manager"]);
    } catch {
      return NextResponse.json(
        { error: "FORBIDDEN", message: "عرض بيانات العملاء متاح للمدير العام ومدير المتجر فقط." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") || "").trim().slice(0, 80);
    const filter = searchParams.get("filter") || "all"; // all | registered | order_only
    const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);
    const pageSize = Math.min(50, Math.max(5, Number.parseInt(searchParams.get("pageSize") || "20", 10) || 20));
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const adminClient = getAdminClient();

    // Safe search sanitization for PostgREST .or() filter
    const safeSearch = search.replace(/[,()%_\\]/g, "");

    let query = adminClient
      .from("customers")
      .select(
        "id, full_name, phone, registered_at, registration_source, marketing_consent, created_at, deleted_at",
        { count: "exact" }
      )
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .range(from, to);

    if (filter === "registered") {
      query = query.not("registered_at", "is", null);
    } else if (filter === "order_only") {
      query = query.is("registered_at", null);
    }

    if (safeSearch) {
      query = query.or(`full_name.ilike.%${safeSearch}%,phone.ilike.%${safeSearch}%`);
    }

    const { data: customers, count, error } = await query;

    if (error) {
      console.error("Admin customers fetch error:", error.message);
      return NextResponse.json(
        { error: "FETCH_FAILED", message: "تعذّر تحميل قائمة العملاء." },
        { status: 400 }
      );
    }

    const ids = (customers || []).map((c) => c.id);
    const couponMap = new Map<string, { code: string; status: string; expiresAt: string }>();
    const orderCountMap = new Map<string, number>();
    const pushCountMap = new Map<string, number>();

    if (ids.length > 0) {
      const [couponsRes, ordersRes, pushRes] = await Promise.all([
        adminClient
          .from("coupons")
          .select("customer_id, code, status, expires_at")
          .in("customer_id", ids)
          .eq("kind", "welcome"),
        adminClient
          .from("orders")
          .select("customer_id")
          .in("customer_id", ids)
          .neq("status", "cancelled"),
        adminClient
          .from("push_subscriptions")
          .select("customer_id")
          .in("customer_id", ids)
          .eq("status", "active"),
      ]);

      if (!couponsRes.error && couponsRes.data) {
        for (const cp of couponsRes.data) {
          let st = cp.status;
          if (st === "issued" && new Date(cp.expires_at).getTime() <= Date.now()) {
            st = "expired";
          }
          couponMap.set(cp.customer_id, {
            code: cp.code,
            status: st,
            expiresAt: cp.expires_at,
          });
        }
      }

      if (!ordersRes.error && ordersRes.data) {
        for (const o of ordersRes.data) {
          orderCountMap.set(o.customer_id, (orderCountMap.get(o.customer_id) ?? 0) + 1);
        }
      }

      if (!pushRes.error && pushRes.data) {
        for (const p of pushRes.data) {
          pushCountMap.set(p.customer_id, (pushCountMap.get(p.customer_id) ?? 0) + 1);
        }
      }
    }

    const rows = (customers || []).map((c) => ({
      id: c.id,
      fullName: c.full_name,
      maskedPhone: maskPhone(c.phone),
      registeredAt: c.registered_at,
      registrationSource: c.registration_source,
      marketingConsent: Boolean(c.marketing_consent),
      createdAt: c.created_at,
      welcomeCoupon: couponMap.get(c.id) ?? null,
      orderCount: orderCountMap.get(c.id) ?? 0,
      activePushDevices: pushCountMap.get(c.id) ?? 0,
    }));

    return NextResponse.json({
      success: true,
      customers: rows,
      pagination: {
        page,
        pageSize,
        total: count ?? 0,
        totalPages: Math.max(1, Math.ceil((count ?? 0) / pageSize)),
      },
    });
  } catch (err) {
    console.error("Admin customers unhandled error:", err);
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "حدث خطأ غير متوقع." },
      { status: 500 }
    );
  }
}
