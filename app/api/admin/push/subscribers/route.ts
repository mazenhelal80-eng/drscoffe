// ==============================================================================
// DR's Coffee — Admin Push Subscribers Management API (Paginated, Searchable)
// File: app/api/admin/push/subscribers/route.ts
// Lists unique customers with Push subscriptions (never counts devices as customers).
// Supports search (name/phone), status filter (active/inactive/all), pagination.
// NEVER exposes endpoints, p256dh, auth keys, or raw phone numbers in list view.
// Restricted to super_admin and store_manager (blocks branch_tablet).
// ==============================================================================

import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/security/auth";
import { maskPhone } from "@/lib/validation/customer";
import { getStoredErrorMeta } from "@/lib/push/errors";

interface SubMetaRow {
  id: string;
  customer_id: string;
  status: "active" | "revoked" | "expired" | "failed";
  platform: string | null;
  browser: string | null;
  created_at: string;
  last_success_at: string | null;
  last_failure_at: string | null;
  last_failure_reason: string | null;
}

export async function GET(request: Request) {
  try {
    try {
      await requireAdmin(["super_admin", "store_manager"]);
    } catch {
      return NextResponse.json(
        { error: "FORBIDDEN", message: "إدارة مشتركي الإشعارات متاحة للمدير العام ومدير المتجر فقط." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") || "").trim().toLowerCase().slice(0, 80);
    const statusFilter = (searchParams.get("status") || "active").trim(); // active | inactive | all
    const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);
    const pageSize = Math.min(50, Math.max(5, Number.parseInt(searchParams.get("pageSize") || "20", 10) || 20));

    const adminClient = getAdminClient();

    // Paginate through all push_subscriptions (safe metadata only — NEVER select endpoint/p256dh/auth)
    const allSubs: SubMetaRow[] = [];
    for (let offset = 0; offset < 50000; offset += 1000) {
      const { data, error } = await adminClient
        .from("push_subscriptions")
        .select(
          "id, customer_id, status, platform, browser, created_at, last_success_at, last_failure_at, last_failure_reason"
        )
        .order("updated_at", { ascending: false })
        .range(offset, offset + 999);

      if (error) {
        return NextResponse.json(
          { error: "FETCH_FAILED", message: "تعذّر تحميل اشتراكات الإشعارات." },
          { status: 400 }
        );
      }
      if (!data || data.length === 0) break;
      allSubs.push(...(data as SubMetaRow[]));
      if (data.length < 1000) break;
    }

    // Group subscriptions by unique customer_id
    const byCustomer = new Map<
      string,
      {
        customerId: string;
        activeDevices: number;
        inactiveDevices: number;
        invalidDevices: number;
        firstSubscribedAt: string;
        lastAcceptedAt: string | null;
        lastFailureAt: string | null;
        lastFailureReason: string | null;
      }
    >();

    let totalActiveDevices = 0;

    for (const s of allSubs) {
      if (s.status === "active") totalActiveDevices++;

      let agg = byCustomer.get(s.customer_id);
      if (!agg) {
        agg = {
          customerId: s.customer_id,
          activeDevices: 0,
          inactiveDevices: 0,
          invalidDevices: 0,
          firstSubscribedAt: s.created_at,
          lastAcceptedAt: null,
          lastFailureAt: null,
          lastFailureReason: null,
        };
        byCustomer.set(s.customer_id, agg);
      }

      if (s.status === "active") {
        agg.activeDevices++;
      } else {
        agg.inactiveDevices++;
        if (s.status === "expired" || s.status === "failed") {
          agg.invalidDevices++;
        }
      }

      if (s.created_at < agg.firstSubscribedAt) {
        agg.firstSubscribedAt = s.created_at;
      }
      if (s.last_success_at && (!agg.lastAcceptedAt || s.last_success_at > agg.lastAcceptedAt)) {
        agg.lastAcceptedAt = s.last_success_at;
      }
      if (s.last_failure_at && (!agg.lastFailureAt || s.last_failure_at > agg.lastFailureAt)) {
        agg.lastFailureAt = s.last_failure_at;
        agg.lastFailureReason = s.last_failure_reason;
      }
    }

    const customerIds = Array.from(byCustomer.keys());
    const customerMap = new Map<
      string,
      { id: string; full_name: string; phone: string; deleted_at: string | null }
    >();

    // Fetch customer profiles in safe batches of 200
    for (let i = 0; i < customerIds.length; i += 200) {
      const batch = customerIds.slice(i, i + 200);
      const { data: custRows } = await adminClient
        .from("customers")
        .select("id, full_name, phone, deleted_at")
        .in("id", batch);

      for (const c of custRows || []) {
        if (!c.deleted_at) {
          customerMap.set(c.id, c);
        }
      }
    }

    let totalActiveSubscribers = 0;
    let totalInactiveSubscribers = 0;

    const allSubscriberRows = [];
    for (const [cid, agg] of byCustomer.entries()) {
      const cust = customerMap.get(cid);
      if (!cust) continue;

      const subscriptionStatus: "active" | "invalid" | "inactive" =
        agg.activeDevices > 0
          ? "active"
          : agg.invalidDevices > 0
          ? "invalid"
          : "inactive";

      if (subscriptionStatus === "active") totalActiveSubscribers++;
      else totalInactiveSubscribers++;

      if (statusFilter === "active" && subscriptionStatus !== "active") continue;
      if (statusFilter === "inactive" && subscriptionStatus === "active") continue;

      if (search) {
        const nameMatch = cust.full_name.toLowerCase().includes(search);
        const phoneMatch = cust.phone.toLowerCase().includes(search);
        if (!nameMatch && !phoneMatch) continue;
      }

      const failMeta = agg.lastFailureReason
        ? getStoredErrorMeta(agg.lastFailureReason)
        : null;

      allSubscriberRows.push({
        customerId: cid,
        fullName: cust.full_name,
        maskedPhone: maskPhone(cust.phone),
        activeDevices: agg.activeDevices,
        inactiveDevices: agg.inactiveDevices,
        subscriptionStatus,
        subscribedAt: agg.firstSubscribedAt,
        lastAcceptedAt: agg.lastAcceptedAt,
        lastFailureAt: agg.lastFailureAt,
        lastFailureCategory: failMeta?.category ?? null,
        lastFailureArabic: failMeta?.arabicExplanation ?? null,
      });
    }

    // Sort: active first, then most recently subscribed
    allSubscriberRows.sort((a, b) => {
      if (a.subscriptionStatus === "active" && b.subscriptionStatus !== "active") return -1;
      if (a.subscriptionStatus !== "active" && b.subscriptionStatus === "active") return 1;
      return b.subscribedAt.localeCompare(a.subscribedAt);
    });

    const totalFiltered = allSubscriberRows.length;
    const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
    const safePage = Math.min(page, totalPages);
    const pagedRows = allSubscriberRows.slice((safePage - 1) * pageSize, safePage * pageSize);

    return NextResponse.json({
      success: true,
      summary: {
        activeSubscriberCustomers: totalActiveSubscribers,
        activeDevices: totalActiveDevices,
        inactiveOrInvalidCustomers: totalInactiveSubscribers,
      },
      subscribers: pagedRows,
      pagination: {
        page: safePage,
        pageSize,
        total: totalFiltered,
        totalPages,
      },
    });
  } catch (err) {
    console.error("Admin push subscribers GET error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "حدث خطأ غير متوقع في تحميل المشتركين." },
      { status: 500 }
    );
  }
}
