// ==============================================================================
// DR's Coffee — Admin Growth Intelligence API (Phase 3 — Africa/Cairo)
// File: app/api/admin/analytics/route.ts
// Uses pure SQL aggregation via get_growth_intelligence_v2 with Africa/Cairo
// calendar boundaries, previous-period comparison deltas, and real DB proofs.
// Restricted to super_admin and store_manager.
// ==============================================================================

import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/security/auth";
import { computePercentDelta, resolveCairoDateRange } from "@/lib/analytics/cairo-range";

export async function GET(request: Request) {
  try {
    try {
      await requireAdmin(["super_admin", "store_manager"]);
    } catch {
      return NextResponse.json(
        { error: "FORBIDDEN", message: "عرض التحليلات متاح للمدير العام ومدير المتجر فقط." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const resolved = resolveCairoDateRange({
      preset: searchParams.get("range"),
      from: searchParams.get("from"),
      to: searchParams.get("to"),
    });

    const adminClient = getAdminClient();

    const { data: rpcData, error: rpcError } = await adminClient.rpc(
      "get_growth_intelligence_v2",
      {
        p_start: resolved.startIso,
        p_end: resolved.endIso,
        p_prev_start: resolved.prevStartIso,
        p_prev_end: resolved.prevEndIso,
      }
    );

    if (!rpcError && rpcData && typeof rpcData === "object") {
      const payload = rpcData as Record<string, unknown>;
      const traffic = (payload.traffic || {}) as Record<string, unknown>;
      const prevTraffic = (traffic.previous || {}) as Record<string, number>;
      const customers = (payload.customers || {}) as Record<string, number>;
      const orders = (payload.orders || {}) as Record<string, number>;

      return NextResponse.json({
        success: true,
        schemaReady: true,
        range: resolved.preset,
        rangeLabelAr: resolved.labelAr,
        cairoFromDate: resolved.cairoFromDate,
        cairoToDate: resolved.cairoToDate,
        timezone: "Africa/Cairo",
        lastUpdatedAt: new Date().toISOString(),
        deltas: {
          uniqueVisitors: computePercentDelta(
            Number(traffic.uniqueVisitors ?? 0),
            Number(prevTraffic.uniqueVisitors ?? 0)
          ),
          sessions: computePercentDelta(
            Number(traffic.sessions ?? 0),
            Number(prevTraffic.sessions ?? 0)
          ),
          pageViews: computePercentDelta(
            Number(traffic.pageViews ?? 0),
            Number(prevTraffic.pageViews ?? 0)
          ),
          returningVisitors: computePercentDelta(
            Number(traffic.returningVisitors ?? 0),
            Number(prevTraffic.returningVisitors ?? 0)
          ),
          periodRegistrations: computePercentDelta(
            Number(customers.periodRegistrations ?? 0),
            Number(customers.prevPeriodRegistrations ?? 0)
          ),
          periodOrders: computePercentDelta(
            Number(orders.periodOrders ?? 0),
            Number(orders.prevPeriodOrders ?? 0)
          ),
          periodRevenue: computePercentDelta(
            Number(orders.periodRevenue ?? 0),
            Number(orders.prevPeriodRevenue ?? 0)
          ),
        },
        ...payload,
      });
    }

    return NextResponse.json(
      {
        error: "ANALYTICS_RPC_UNAVAILABLE",
        message: "دالة التحليلات المتقدمة (get_growth_intelligence_v2) غير مفعلة على قاعدة البيانات بعد.",
      },
      { status: 503 }
    );
  } catch (err) {
    console.error("Admin analytics v2 error:", err);
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "حدث خطأ غير متوقع في تحميل التحليلات." },
      { status: 500 }
    );
  }
}
