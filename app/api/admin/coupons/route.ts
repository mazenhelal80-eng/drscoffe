// ==============================================================================
// DR's Coffee — Admin Coupons Inspection API
// File: app/api/admin/coupons/route.ts
// Restricted to super_admin and store_manager.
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
        { error: "FORBIDDEN", message: "عرض الكوبونات متاح للمدير العام ومدير المتجر فقط." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const statusFilter = searchParams.get("status") || "all";
    const search = (searchParams.get("search") || "").trim().toUpperCase().replace(/[,()%_\\]/g, "").slice(0, 40);
    const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);
    const pageSize = Math.min(50, Math.max(5, Number.parseInt(searchParams.get("pageSize") || "20", 10) || 20));
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const adminClient = getAdminClient();
    let query = adminClient
      .from("coupons")
      .select(
        "id, code, customer_id, kind, discount_type, discount_value, status, issued_at, expires_at, reserved_order_id, redeemed_order_id, redeemed_at",
        { count: "exact" }
      )
      .order("issued_at", { ascending: false })
      .range(from, to);

    if (["issued", "reserved", "redeemed", "expired", "revoked"].includes(statusFilter)) {
      query = query.eq("status", statusFilter as "issued" | "reserved" | "redeemed" | "expired" | "revoked");
    }

    if (search) {
      query = query.ilike("code", `%${search}%`);
    }

    const { data: coupons, count, error } = await query;

    if (error) {
      console.error("Admin coupons fetch error:", error.message);
      return NextResponse.json(
        { error: "FETCH_FAILED", message: "تعذّر تحميل الكوبونات." },
        { status: 400 }
      );
    }

    const customerIds = Array.from(new Set((coupons || []).map((c) => c.customer_id)));
    const orderIds = Array.from(
      new Set(
        (coupons || [])
          .flatMap((c) => [c.redeemed_order_id, c.reserved_order_id])
          .filter((v): v is string => Boolean(v))
      )
    );

    const customerMap = new Map<string, { fullName: string; maskedPhone: string }>();
    const orderMap = new Map<string, { orderNumber: string; status: string }>();

    if (customerIds.length > 0) {
      const { data: custs } = await adminClient
        .from("customers")
        .select("id, full_name, phone")
        .in("id", customerIds);
      for (const c of custs || []) {
        customerMap.set(c.id, { fullName: c.full_name, maskedPhone: maskPhone(c.phone) });
      }
    }

    if (orderIds.length > 0) {
      const { data: ords } = await adminClient
        .from("orders")
        .select("id, order_number, status")
        .in("id", orderIds);
      for (const o of ords || []) {
        orderMap.set(o.id, { orderNumber: o.order_number, status: o.status });
      }
    }

    const nowMs = Date.now();
    const rows = (coupons || []).map((cp) => {
      let effectiveStatus = cp.status;
      if (effectiveStatus === "issued" && new Date(cp.expires_at).getTime() <= nowMs) {
        effectiveStatus = "expired";
      }
      const linkedOrderId = cp.redeemed_order_id || cp.reserved_order_id;
      return {
        id: cp.id,
        code: cp.code,
        kind: cp.kind,
        discountType: cp.discount_type,
        discountValue: Number(cp.discount_value),
        status: effectiveStatus,
        issuedAt: cp.issued_at,
        expiresAt: cp.expires_at,
        redeemedAt: cp.redeemed_at,
        customerId: cp.customer_id,
        customer: customerMap.get(cp.customer_id) ?? null,
        linkedOrder: linkedOrderId ? orderMap.get(linkedOrderId) ?? null : null,
      };
    });

    return NextResponse.json({
      success: true,
      coupons: rows,
      pagination: {
        page,
        pageSize,
        total: count ?? 0,
        totalPages: Math.max(1, Math.ceil((count ?? 0) / pageSize)),
      },
    });
  } catch (err) {
    console.error("Admin coupons unhandled error:", err);
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "حدث خطأ غير متوقع." },
      { status: 500 }
    );
  }
}
