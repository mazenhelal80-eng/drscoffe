// ==============================================================================
// DR's Coffee — Admin Campaigns List & Create API
// File: app/api/admin/campaigns/route.ts
// GET: Searchable, filterable, sortable campaign list with real performance metrics.
// POST: Creates a Draft or Scheduled campaign (NEVER auto-sends on save).
// Restricted to super_admin and store_manager.
// ==============================================================================

import crypto from "crypto";
import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/security/auth";
import { checkDurableRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { validateNotificationPayload } from "@/lib/push/validation";
import {
  evaluateSegmentAudience,
  sanitizeSegmentLogic,
  sanitizeSegmentRules,
} from "@/lib/campaigns/segments";
import type { CampaignGoal, CampaignStatus } from "@/lib/campaigns/types";
import type { Json } from "@/types/database";

const VALID_GOALS = new Set<CampaignGoal>([
  "new_offer",
  "returning_customers",
  "offer_reminder",
  "new_product",
  "increase_visits",
  "reactivate_inactive",
  "seasonal",
  "custom",
]);

const VALID_STATUSES = new Set<CampaignStatus>([
  "draft",
  "scheduled",
  "queued",
  "sending",
  "completed",
  "partially_failed",
  "failed",
  "cancelled",
]);

export async function GET(request: Request) {
  try {
    try {
      await requireAdmin(["super_admin", "store_manager"]);
    } catch {
      return NextResponse.json(
        { error: "FORBIDDEN", message: "إدارة الحملات متاحة للمدير العام ومدير المتجر فقط." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") || "").trim().slice(0, 80);
    const status = (searchParams.get("status") || "all").trim();
    const sort = (searchParams.get("sort") || "newest").trim();

    const adminClient = getAdminClient();
    let query = adminClient.from("campaigns").select("*").limit(100);

    if (status !== "all" && VALID_STATUSES.has(status as CampaignStatus)) {
      query = query.eq("status", status as CampaignStatus);
    }

    const safeSearch = search.replace(/[,()%_\\]/g, "");
    if (safeSearch) {
      query = query.or(`name.ilike.%${safeSearch}%,title.ilike.%${safeSearch}%`);
    }

    if (sort === "scheduled") {
      query = query.order("scheduled_at", { ascending: true, nullsFirst: false });
    } else if (sort === "clicks") {
      query = query.order("clicked_count", { ascending: false });
    } else {
      query = query.order("created_at", { ascending: false });
    }

    const { data: campaigns, error } = await query;
    if (error) {
      return NextResponse.json(
        { error: "FETCH_FAILED", message: "تعذّر تحميل قائمة الحملات." },
        { status: 400 }
      );
    }

    // Attach verified attributed order counts per campaign
    const campIds = (campaigns || []).map((c) => c.id);
    const attrOrderMap = new Map<string, { orders: number; revenue: number }>();

    if (campIds.length > 0) {
      const { data: attrOrders } = await adminClient
        .from("orders")
        .select("attributed_campaign_id, total, subtotal")
        .in("attributed_campaign_id", campIds)
        .neq("status", "cancelled");

      for (const o of attrOrders || []) {
        if (!o.attributed_campaign_id) continue;
        const cur = attrOrderMap.get(o.attributed_campaign_id) || { orders: 0, revenue: 0 };
        cur.orders += 1;
        cur.revenue += Number(o.total ?? o.subtotal ?? 0);
        attrOrderMap.set(o.attributed_campaign_id, cur);
      }
    }

    const rows = (campaigns || []).map((c) => {
      const attr = attrOrderMap.get(c.id) || { orders: 0, revenue: 0 };
      const clickRate =
        c.accepted_count > 0
          ? Math.min(100, Math.round((c.clicked_count / c.accepted_count) * 1000) / 10)
          : 0;

      return {
        ...c,
        clickRate,
        attributedOrders: attr.orders,
        attributedRevenue: Math.round(attr.revenue * 100) / 100,
      };
    });

    return NextResponse.json({
      success: true,
      campaigns: rows,
    });
  } catch (err) {
    console.error("Admin campaigns GET error:", err);
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "حدث خطأ غير متوقع." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    let admin;
    try {
      admin = await requireAdmin(["super_admin", "store_manager"]);
    } catch {
      return NextResponse.json(
        { error: "FORBIDDEN", message: "إنشاء الحملات متاح للمدير العام ومدير المتجر فقط." },
        { status: 403 }
      );
    }

    const clientIp = getClientIp(request.headers);
    const rate = await checkDurableRateLimit(`admin_camp_create:${clientIp}`, {
      limit: 30,
      windowSeconds: 300,
    });
    if (!rate.success) {
      return NextResponse.json(
        { error: "RATE_LIMIT_EXCEEDED", message: "تم تجاوز الحد الأقصى لإنشاء الحملات." },
        { status: 429 }
      );
    }

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
    }

    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (name.length < 2 || name.length > 100) {
      return NextResponse.json(
        { error: "INVALID_NAME", message: "اسم الحملة يجب أن يكون بين 2 و100 حرف." },
        { status: 400 }
      );
    }

    const rawGoal = typeof body.goal === "string" ? body.goal.trim() : "custom";
    const goal: CampaignGoal = VALID_GOALS.has(rawGoal as CampaignGoal)
      ? (rawGoal as CampaignGoal)
      : "custom";

    const payloadCheck = validateNotificationPayload({
      title: body.title,
      body: body.body,
      targetUrl: body.targetUrl ?? "/",
      imageUrl: body.imageUrl,
      notificationType: "campaign",
    });

    if (!payloadCheck.valid) {
      return NextResponse.json(
        { error: "INVALID_PAYLOAD", message: payloadCheck.message },
        { status: 400 }
      );
    }

    const ctaLabel =
      typeof body.ctaLabel === "string" && body.ctaLabel.trim()
        ? body.ctaLabel.trim().slice(0, 40)
        : null;

    const rules = sanitizeSegmentRules(body.segmentRules);
    const logic = sanitizeSegmentLogic(body.segmentLogic);

    // Save mode: strictly draft or scheduled (NEVER auto-sends on create!)
    const mode = body.mode === "scheduled" ? "scheduled" : "draft";
    let scheduledAtIso: string | null = null;

    if (mode === "scheduled") {
      const rawScheduled = typeof body.scheduledAt === "string" ? body.scheduledAt.trim() : "";
      const dt = rawScheduled ? new Date(rawScheduled) : null;
      if (!dt || Number.isNaN(dt.getTime())) {
        return NextResponse.json(
          { error: "INVALID_SCHEDULE", message: "يرجى تحديد تاريخ ووقت صالحين لجدولة الحملة." },
          { status: 400 }
        );
      }
      if (dt.getTime() <= Date.now() + 30_000) {
        return NextResponse.json(
          { error: "SCHEDULE_IN_PAST", message: "يجب أن يكون موعد الجدولة في المستقبل." },
          { status: 400 }
        );
      }
      scheduledAtIso = dt.toISOString();
    }

    const evaluated = await evaluateSegmentAudience({ rules, logic });
    const adminClient = getAdminClient();

    const { data: created, error: insertErr } = await adminClient
      .from("campaigns")
      .insert({
        name,
        goal,
        status: mode,
        segment_rules: rules as unknown as Json,
        segment_logic: logic,
        title: payloadCheck.data.title,
        body: payloadCheck.data.body,
        target_url: payloadCheck.data.targetUrl,
        image_url: payloadCheck.data.imageUrl,
        cta_label: ctaLabel,
        scheduled_at: scheduledAtIso,
        created_by_user_id: admin.userId,
        idempotency_key: `camp_${crypto.randomBytes(12).toString("hex")}`,
        targeted_customers_count: evaluated.preview.eligiblePushCustomersCount,
        eligible_subscriptions_count: evaluated.preview.expectedDevicesCount,
      })
      .select("*")
      .single();

    if (insertErr || !created) {
      console.error("Campaign create error:", insertErr?.message);
      return NextResponse.json(
        { error: "CREATE_FAILED", message: "تعذّر حفظ الحملة حالياً." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        campaign: created,
        audiencePreview: evaluated.preview,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Admin campaigns POST error:", err);
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "حدث خطأ غير متوقع." },
      { status: 500 }
    );
  }
}
