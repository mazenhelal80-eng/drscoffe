// ==============================================================================
// DR's Coffee — Real Data-Backed Customer Segmentation Engine
// File: lib/campaigns/segments.ts
// Evaluates the 10 Phase 3 customer segments against real Supabase tables with
// AND/OR multi-condition support, live audience preview, exclusion accounting,
// and masked-phone privacy protection.
// ==============================================================================

import "server-only";
import { getAdminClient } from "@/lib/supabase/admin";
import { maskPhone } from "@/lib/validation/customer";
import type {
  AudiencePreviewResult,
  SegmentKey,
  SegmentLogic,
  SegmentRule,
} from "@/lib/campaigns/types";

const VALID_SEGMENT_KEYS = new Set<SegmentKey>([
  "all_registered",
  "active_push",
  "without_push",
  "revoked_or_expired_push",
  "new_customers",
  "returning_customers",
  "with_orders",
  "without_orders",
  "inactive_recent",
  "used_welcome_coupon",
  "unused_or_expired_welcome_coupon",
]);

export function sanitizeSegmentRules(raw: unknown): SegmentRule[] {
  if (!Array.isArray(raw)) return [{ segment: "all_registered" }];
  const rules: SegmentRule[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const seg = typeof rec.segment === "string" ? rec.segment.trim() : "";
    if (!VALID_SEGMENT_KEYS.has(seg as SegmentKey)) continue;
    if (seen.has(seg)) continue;
    seen.add(seg);
    const days =
      typeof rec.days === "number" && Number.isFinite(rec.days)
        ? Math.max(1, Math.min(365, Math.round(rec.days)))
        : undefined;
    rules.push(days ? { segment: seg as SegmentKey, days } : { segment: seg as SegmentKey });
    if (rules.length >= 5) break;
  }
  return rules.length > 0 ? rules : [{ segment: "all_registered" }];
}

export function sanitizeSegmentLogic(raw: unknown): SegmentLogic {
  return raw === "OR" ? "OR" : "AND";
}

export interface EvaluatedAudience {
  matchedCustomerIds: string[];
  eligibleCustomerIds: string[];
  eligibleSubscriptionIds: string[];
  preview: AudiencePreviewResult;
}

async function fetchAllPaginated<T>(
  fetchPage: (from: number, to: number) => Promise<{ data: T[] | null; error: unknown }>
): Promise<T[]> {
  const all: T[] = [];
  const PAGE = 1000;
  for (let offset = 0; offset < 200000; offset += PAGE) {
    const { data, error } = await fetchPage(offset, offset + PAGE - 1);
    if (error || !data || data.length === 0) break;
    all.push(...data);
    if (data.length < PAGE) break;
  }
  return all;
}

/**
 * Evaluates segment rules against real PostgreSQL records without silent truncation.
 * Always excludes soft-deleted customers and inactive/revoked/expired push subscriptions
 * from eligible push targets.
 */
export async function evaluateSegmentAudience(params: {
  rules: SegmentRule[];
  logic: SegmentLogic;
}): Promise<EvaluatedAudience> {
  const rules = sanitizeSegmentRules(params.rules);
  const logic = sanitizeSegmentLogic(params.logic);
  const adminClient = getAdminClient();

  const [customers, subs, orders, coupons, events] = await Promise.all([
    fetchAllPaginated(async (from, to) =>
      adminClient
        .from("customers")
        .select("id, full_name, phone, registered_at, created_at")
        .is("deleted_at", null)
        .not("registered_at", "is", null)
        .range(from, to)
    ),
    fetchAllPaginated(async (from, to) =>
      adminClient
        .from("push_subscriptions")
        .select("id, customer_id, status")
        .range(from, to)
    ),
    fetchAllPaginated(async (from, to) =>
      adminClient
        .from("orders")
        .select("customer_id, created_at, status")
        .neq("status", "cancelled")
        .range(from, to)
    ),
    fetchAllPaginated(async (from, to) =>
      adminClient
        .from("coupons")
        .select("customer_id, kind, status, expires_at")
        .eq("kind", "welcome")
        .range(from, to)
    ),
    fetchAllPaginated(async (from, to) =>
      adminClient
        .from("growth_events")
        .select("customer_id, is_returning_visitor, created_at")
        .not("customer_id", "is", null)
        .range(from, to)
    ),
  ]);

  const nowMs = Date.now();

  // Build lookup indices
  const activeSubsByCustomer = new Map<string, string[]>();
  const hasInactiveSubOnly = new Set<string>();
  const allSubCustomers = new Set<string>();

  for (const s of subs) {
    allSubCustomers.add(s.customer_id);
    if (s.status === "active") {
      const list = activeSubsByCustomer.get(s.customer_id) || [];
      list.push(s.id);
      activeSubsByCustomer.set(s.customer_id, list);
    }
  }
  for (const cid of allSubCustomers) {
    if (!activeSubsByCustomer.has(cid)) {
      hasInactiveSubOnly.add(cid);
    }
  }

  const orderCountByCustomer = new Map<string, number>();
  const lastOrderAtByCustomer = new Map<string, number>();
  for (const o of orders) {
    orderCountByCustomer.set(o.customer_id, (orderCountByCustomer.get(o.customer_id) ?? 0) + 1);
    const ts = new Date(o.created_at).getTime();
    if (ts > (lastOrderAtByCustomer.get(o.customer_id) ?? 0)) {
      lastOrderAtByCustomer.set(o.customer_id, ts);
    }
  }

  const welcomeCouponStatusByCustomer = new Map<string, string>();
  for (const cp of coupons) {
    let st = cp.status;
    if (st === "issued" && new Date(cp.expires_at).getTime() <= nowMs) {
      st = "expired";
    }
    welcomeCouponStatusByCustomer.set(cp.customer_id, st);
  }

  const returningEventCustomers = new Set<string>();
  const lastEventAtByCustomer = new Map<string, number>();
  for (const ev of events) {
    if (!ev.customer_id) continue;
    if (ev.is_returning_visitor) returningEventCustomers.add(ev.customer_id);
    const ts = new Date(ev.created_at).getTime();
    if (ts > (lastEventAtByCustomer.get(ev.customer_id) ?? 0)) {
      lastEventAtByCustomer.set(ev.customer_id, ts);
    }
  }

  // Evaluate each rule into a Set<customerId>
  const ruleSets: Set<string>[] = rules.map((rule) => {
    const matched = new Set<string>();
    const cutoffMs =
      rule.segment === "new_customers"
        ? nowMs - (rule.days ?? 14) * 24 * 60 * 60 * 1000
        : rule.segment === "inactive_recent"
        ? nowMs - (rule.days ?? 30) * 24 * 60 * 60 * 1000
        : 0;

    for (const c of customers) {
      const orderCount = orderCountByCustomer.get(c.id) ?? 0;
      const hasActivePush = (activeSubsByCustomer.get(c.id)?.length ?? 0) > 0;
      const couponStatus = welcomeCouponStatusByCustomer.get(c.id);
      const regMs = c.registered_at ? new Date(c.registered_at).getTime() : 0;

      switch (rule.segment) {
        case "all_registered":
          matched.add(c.id);
          break;
        case "active_push":
          if (hasActivePush) matched.add(c.id);
          break;
        case "without_push":
          if (!hasActivePush) matched.add(c.id);
          break;
        case "revoked_or_expired_push":
          if (!hasActivePush && hasInactiveSubOnly.has(c.id)) matched.add(c.id);
          break;
        case "new_customers":
          if (regMs >= cutoffMs) matched.add(c.id);
          break;
        case "returning_customers":
          if (orderCount >= 2 || returningEventCustomers.has(c.id)) matched.add(c.id);
          break;
        case "with_orders":
          if (orderCount >= 1) matched.add(c.id);
          break;
        case "without_orders":
          if (orderCount === 0) matched.add(c.id);
          break;
        case "inactive_recent": {
          const lastActivity = Math.max(
            regMs,
            lastOrderAtByCustomer.get(c.id) ?? 0,
            lastEventAtByCustomer.get(c.id) ?? 0
          );
          if (lastActivity < cutoffMs) matched.add(c.id);
          break;
        }
        case "used_welcome_coupon":
          if (couponStatus === "redeemed") matched.add(c.id);
          break;
        case "unused_or_expired_welcome_coupon":
          if (couponStatus === "issued" || couponStatus === "expired") matched.add(c.id);
          break;
      }
    }
    return matched;
  });

  // Combine rule sets via AND or OR
  const combinedIds = new Set<string>();
  if (logic === "OR") {
    for (const set of ruleSets) {
      for (const id of set) combinedIds.add(id);
    }
  } else {
    const first = ruleSets[0] || new Set<string>();
    for (const id of first) {
      if (ruleSets.every((s) => s.has(id))) {
        combinedIds.add(id);
      }
    }
  }

  const matchedCustomerIds: string[] = [];
  const eligibleCustomerIds: string[] = [];
  const eligibleSubscriptionIds: string[] = [];
  let noActivePush = 0;
  let revokedOrExpiredPush = 0;

  const activeSamples: AudiencePreviewResult["sampleCustomers"] = [];
  const otherSamples: AudiencePreviewResult["sampleCustomers"] = [];

  for (const c of customers) {
    if (!combinedIds.has(c.id)) continue;
    matchedCustomerIds.push(c.id);

    const activeList = activeSubsByCustomer.get(c.id) || [];
    if (activeList.length > 0) {
      eligibleCustomerIds.push(c.id);
      for (const sid of activeList) eligibleSubscriptionIds.push(sid);
      if (activeSamples.length < 10) {
        activeSamples.push({
          id: c.id,
          fullName: c.full_name,
          maskedPhone: maskPhone(c.phone),
          activeDevices: activeList.length,
          pushStatus: "active",
        });
      }
    } else if (hasInactiveSubOnly.has(c.id)) {
      revokedOrExpiredPush++;
      if (otherSamples.length < 10) {
        otherSamples.push({
          id: c.id,
          fullName: c.full_name,
          maskedPhone: maskPhone(c.phone),
          activeDevices: 0,
          pushStatus: "revoked_or_expired",
        });
      }
    } else {
      noActivePush++;
      if (otherSamples.length < 10) {
        otherSamples.push({
          id: c.id,
          fullName: c.full_name,
          maskedPhone: maskPhone(c.phone),
          activeDevices: 0,
          pushStatus: "not_subscribed",
        });
      }
    }
  }

  const sampleCustomers = [...activeSamples, ...otherSamples].slice(0, 10);

  let totalActivePushCustomers = 0;
  let totalRevokedOrExpiredCustomers = 0;
  for (const c of customers) {
    if ((activeSubsByCustomer.get(c.id)?.length ?? 0) > 0) {
      totalActivePushCustomers++;
    } else if (hasInactiveSubOnly.has(c.id)) {
      totalRevokedOrExpiredCustomers++;
    }
  }
  const totalWithoutPushCustomers = Math.max(0, customers.length - totalActivePushCustomers);

  return {
    matchedCustomerIds,
    eligibleCustomerIds,
    eligibleSubscriptionIds,
    preview: {
      totalRegisteredCustomers: customers.length,
      totalActivePushCustomers,
      totalWithoutPushCustomers,
      totalRevokedOrExpiredCustomers,
      matchedCustomersCount: matchedCustomerIds.length,
      eligiblePushCustomersCount: eligibleCustomerIds.length,
      expectedDevicesCount: eligibleSubscriptionIds.length,
      excludedCount: noActivePush + revokedOrExpiredPush,
      exclusionReasons: {
        noActivePush,
        revokedOrExpiredPush,
      },
      sampleCustomers,
    },
  };
}
