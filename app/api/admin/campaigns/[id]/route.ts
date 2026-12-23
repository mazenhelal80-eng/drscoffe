// ==============================================================================
// DR's Coffee — Admin Single Campaign Detail, Update & Cancel API
// File: app/api/admin/campaigns/[id]/route.ts
// GET: Full campaign details + delivery breakdown + verified attributed orders.
// PATCH: Edit draft/scheduled campaign or cancel a scheduled/queued campaign.
// DELETE: Delete a draft or cancelled campaign.
// Restricted to super_admin and store_manager.
// ==============================================================================

import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/security/auth";
import { validateNotificationPayload } from "@/lib/push/validation";
import {
  evaluateSegmentAudience,
  sanitizeSegmentLogic,
  sanitizeSegmentRules,
} from "@/lib/campaigns/segments";
import type { Json } from "@/types/database";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    try {
      await requireAdmin(["super_admin", "store_manager"]);
    } catch {
      return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    }

    const { id } = await context.params;
    if (!UUID_REGEX.test(id)) {
      return NextResponse.json({ error: "INVALID_ID" }, { status: 400 });
    }

    const adminClient = getAdminClient();
    const { data: campaign, error } = await adminClient
      .from("campaigns")
      .select("*")
      .eq("id", id)
      .single();

    if (error || !campaign) {
      return NextResponse.json({ error: "NOT_FOUND", message: "الحملة غير موجودة." }, { status: 404 });
    }

    const deliveryStats = {
      queued: 0,
      attempted: 0,
      accepted: 0,
      failed: 0,
      clicked: 0,
      closed: 0,
    };

    if (campaign.notification_id) {
      const { data: deliveries } = await adminClient
        .from("notification_deliveries")
        .select("status, attempted_at, accepted_at, clicked_at, closed_at")
        .eq("notification_id", campaign.notification_id);

      for (const d of deliveries || []) {
        if (d.status === "queued") deliveryStats.queued++;
        if (d.attempted_at) deliveryStats.attempted++;
        if (d.accepted_at) deliveryStats.accepted++;
        if (d.status === "failed") deliveryStats.failed++;
        if (d.clicked_at) deliveryStats.clicked++;
        if (d.closed_at) deliveryStats.closed++;
      }
    }

    const { data: attrOrders } = await adminClient
      .from("orders")
      .select("id, order_number, status, total, subtotal, created_at")
      .eq("attributed_campaign_id", campaign.id)
      .neq("status", "cancelled")
      .order("created_at", { ascending: false })
      .limit(20);

    const attributedRevenue = (attrOrders || []).reduce(
      (sum, o) => sum + Number(o.total ?? o.subtotal ?? 0),
      0
    );

    const clickRate =
      deliveryStats.accepted > 0
        ? Math.min(100, Math.round((deliveryStats.clicked / deliveryStats.accepted) * 1000) / 10)
        : 0;

    return NextResponse.json({
      success: true,
      campaign,
      deliveryStats,
      clickRate,
      attributedOrders: attrOrders || [],
      attributedRevenue: Math.round(attributedRevenue * 100) / 100,
    });
  } catch (err) {
    console.error("Campaign detail GET error:", err);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    try {
      await requireAdmin(["super_admin", "store_manager"]);
    } catch {
      return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    }

    const { id } = await context.params;
    if (!UUID_REGEX.test(id)) {
      return NextResponse.json({ error: "INVALID_ID" }, { status: 400 });
    }

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
    }

    const adminClient = getAdminClient();
    const { data: existing, error: fetchErr } = await adminClient
      .from("campaigns")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchErr || !existing) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }

    // Action: Cancel scheduled / queued / draft campaign before sending starts
    if (body.action === "cancel") {
      if (
        existing.status !== "draft" &&
        existing.status !== "scheduled" &&
        existing.status !== "queued"
      ) {
        return NextResponse.json(
          {
            error: "CANNOT_CANCEL",
            message: "لا يمكن إلغاء حملة بدأت بالفعل أو اكتمل إرسالها.",
          },
          { status: 409 }
        );
      }

      const nowIso = new Date().toISOString();
      const { data: updated, error: updErr } = await adminClient
        .from("campaigns")
        .update({
          status: "cancelled",
          cancelled_at: nowIso,
          worker_lock_id: null,
          worker_locked_at: null,
          updated_at: nowIso,
        })
        .eq("id", id)
        .in("status", ["draft", "scheduled", "queued"])
        .select("*")
        .single();

      if (updErr || !updated) {
        return NextResponse.json({ error: "CANCEL_FAILED" }, { status: 409 });
      }
      return NextResponse.json({ success: true, campaign: updated });
    }

    // Editing fields is only allowed while campaign is draft or scheduled
    if (existing.status !== "draft" && existing.status !== "scheduled") {
      return NextResponse.json(
        { error: "NOT_EDITABLE", message: "يمكن تعديل المسودات والحملات المجدولة فقط." },
        { status: 409 }
      );
    }

    const payloadCheck = validateNotificationPayload({
      title: body.title ?? existing.title,
      body: body.body ?? existing.body,
      targetUrl: body.targetUrl ?? existing.target_url,
      imageUrl: body.imageUrl !== undefined ? body.imageUrl : existing.image_url,
      notificationType: "campaign",
    });

    if (!payloadCheck.valid) {
      return NextResponse.json(
        { error: "INVALID_PAYLOAD", message: payloadCheck.message },
        { status: 400 }
      );
    }

    const rules = body.segmentRules
      ? sanitizeSegmentRules(body.segmentRules)
      : sanitizeSegmentRules(existing.segment_rules);
    const logic = body.segmentLogic
      ? sanitizeSegmentLogic(body.segmentLogic)
      : sanitizeSegmentLogic(existing.segment_logic);

    const evaluated = await evaluateSegmentAudience({ rules, logic });

    let nextStatus = existing.status;
    let nextScheduledAt = existing.scheduled_at;
    if (body.mode === "scheduled" && typeof body.scheduledAt === "string") {
      const dt = new Date(body.scheduledAt);
      if (Number.isNaN(dt.getTime()) || dt.getTime() <= Date.now() + 30_000) {
        return NextResponse.json(
          { error: "INVALID_SCHEDULE", message: "موعد الجدولة غير صالح أو في الماضي." },
          { status: 400 }
        );
      }
      nextStatus = "scheduled";
      nextScheduledAt = dt.toISOString();
    } else if (body.mode === "draft") {
      nextStatus = "draft";
      nextScheduledAt = null;
    }

    const { data: updated, error: updErr } = await adminClient
      .from("campaigns")
      .update({
        name:
          typeof body.name === "string" && body.name.trim().length >= 2
            ? body.name.trim().slice(0, 100)
            : existing.name,
        title: payloadCheck.data.title,
        body: payloadCheck.data.body,
        target_url: payloadCheck.data.targetUrl,
        image_url: payloadCheck.data.imageUrl,
        cta_label:
          typeof body.ctaLabel === "string"
            ? body.ctaLabel.trim().slice(0, 40) || null
            : existing.cta_label,
        segment_rules: rules as unknown as Json,
        segment_logic: logic,
        status: nextStatus,
        scheduled_at: nextScheduledAt,
        targeted_customers_count: evaluated.preview.eligiblePushCustomersCount,
        eligible_subscriptions_count: evaluated.preview.expectedDevicesCount,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("*")
      .single();

    if (updErr || !updated) {
      return NextResponse.json({ error: "UPDATE_FAILED" }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      campaign: updated,
      audiencePreview: evaluated.preview,
    });
  } catch (err) {
    console.error("Campaign PATCH error:", err);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    try {
      await requireAdmin(["super_admin", "store_manager"]);
    } catch {
      return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    }

    const { id } = await context.params;
    if (!UUID_REGEX.test(id)) {
      return NextResponse.json({ error: "INVALID_ID" }, { status: 400 });
    }

    const adminClient = getAdminClient();
    const { data: existing } = await adminClient
      .from("campaigns")
      .select("status")
      .eq("id", id)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }

    if (existing.status !== "draft" && existing.status !== "cancelled") {
      return NextResponse.json(
        { error: "CANNOT_DELETE", message: "يمكن حذف المسودات أو الحملات الملغاة فقط." },
        { status: 409 }
      );
    }

    await adminClient.from("campaigns").delete().eq("id", id);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Campaign DELETE error:", err);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
