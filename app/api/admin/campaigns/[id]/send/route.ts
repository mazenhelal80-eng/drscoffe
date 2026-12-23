// ==============================================================================
// DR's Coffee — Admin Campaign Send (Send Test / Send Now with Explicit Confirm)
// File: app/api/admin/campaigns/[id]/send/route.ts
// Restricted to super_admin and store_manager.
// - mode: "send_test" -> sends to a single test customerId without changing campaign status.
// - mode: "send_now"  -> requires explicit { confirm: true }, claims atomically,
//   and runs a bounded batch via executeCampaignBatch.
// ==============================================================================

import crypto from "crypto";
import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/security/auth";
import { checkDurableRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { isPushConfigured } from "@/lib/push/config";
import { executeCampaignBatch, sendNotificationToCustomer } from "@/lib/push/engine";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    let admin;
    try {
      admin = await requireAdmin(["super_admin", "store_manager"]);
    } catch {
      return NextResponse.json(
        { error: "FORBIDDEN", message: "إرسال الحملات متاح للمدير العام ومدير المتجر فقط." },
        { status: 403 }
      );
    }

    if (!isPushConfigured()) {
      return NextResponse.json(
        { error: "PUSH_NOT_CONFIGURED", message: "مفاتيح VAPID غير مضبوطة على الخادم حالياً." },
        { status: 503 }
      );
    }

    const { id } = await context.params;
    if (!UUID_REGEX.test(id)) {
      return NextResponse.json({ error: "INVALID_ID" }, { status: 400 });
    }

    const clientIp = getClientIp(request.headers);
    const rate = await checkDurableRateLimit(`admin_camp_send:${clientIp}`, {
      limit: 15,
      windowSeconds: 300,
    });
    if (!rate.success) {
      return NextResponse.json(
        { error: "RATE_LIMIT_EXCEEDED", message: "تم تجاوز الحد الأقصى لمحاولات الإرسال." },
        { status: 429 }
      );
    }

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
    }

    const adminClient = getAdminClient();
    const { data: campaign, error: fetchErr } = await adminClient
      .from("campaigns")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchErr || !campaign) {
      return NextResponse.json({ error: "NOT_FOUND", message: "الحملة غير موجودة." }, { status: 404 });
    }

    const mode = body.mode === "send_test" ? "send_test" : "send_now";

    // Mode 1: Send Test to one selected customer
    if (mode === "send_test") {
      const testCustomerId = typeof body.testCustomerId === "string" ? body.testCustomerId.trim() : "";
      if (!UUID_REGEX.test(testCustomerId)) {
        return NextResponse.json(
          { error: "INVALID_TEST_CUSTOMER", message: "يرجى اختيار عميل تجريبي لديه اشتراك إشعارات نشط." },
          { status: 400 }
        );
      }

      try {
        const summary = await sendNotificationToCustomer({
          customerId: testCustomerId,
          payload: {
            title: `[تجربة] ${campaign.title}`.slice(0, 80),
            body: campaign.body,
            targetUrl: campaign.target_url,
            iconUrl: "/icons/icon-192x192.png",
            badgeUrl: "/icons/icon-192x192.png",
            imageUrl: campaign.image_url,
            notificationType: "test",
          },
          createdByUserId: admin.userId,
          idempotencyKey: `camptest_${campaign.id}_${crypto.randomBytes(6).toString("hex")}`,
        });

        return NextResponse.json({
          success: true,
          mode: "send_test",
          summary,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "";
        if (msg === "NO_ACTIVE_SUBSCRIPTIONS") {
          return NextResponse.json(
            { error: "NO_ACTIVE_SUBSCRIPTIONS", message: "العميل المختار ليس لديه اشتراك إشعارات نشط." },
            { status: 400 }
          );
        }
        throw err;
      }
    }

    // Mode 2: Send Now — requires explicit confirmation flag
    if (body.confirm !== true) {
      return NextResponse.json(
        {
          error: "CONFIRMATION_REQUIRED",
          message: "يجب تأكيد إرسال الحملة صراحةً قبل البدء.",
        },
        { status: 400 }
      );
    }

    if (
      campaign.status !== "draft" &&
      campaign.status !== "scheduled" &&
      campaign.status !== "queued"
    ) {
      return NextResponse.json(
        {
          error: "ALREADY_SENT_OR_LOCKED",
          message: "لا يمكن إعادة إرسال هذه الحملة (إما قيد الإرسال أو مكتملة أو ملغاة).",
        },
        { status: 409 }
      );
    }

    // Atomically lock campaign from draft/scheduled/queued -> sending
    const workerId = `admin_${admin.userId.slice(0, 8)}_${crypto.randomBytes(4).toString("hex")}`;
    const nowIso = new Date().toISOString();
    const { data: locked, error: lockErr } = await adminClient
      .from("campaigns")
      .update({
        status: "sending",
        worker_lock_id: workerId,
        worker_locked_at: nowIso,
        started_at: campaign.started_at || nowIso,
        updated_at: nowIso,
      })
      .eq("id", campaign.id)
      .in("status", ["draft", "scheduled", "queued"])
      .select("id")
      .maybeSingle();

    if (lockErr || !locked) {
      return NextResponse.json(
        { error: "CONCURRENT_SEND_BLOCKED", message: "الحملة قيد الإرسال بالفعل من طلب آخر." },
        { status: 409 }
      );
    }

    const result = await executeCampaignBatch({
      campaignId: campaign.id,
      workerId,
    });

    return NextResponse.json({
      success: true,
      mode: "send_now",
      result,
    });
  } catch (err) {
    console.error("Campaign send error:", err);
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "حدث خطأ أثناء إرسال الحملة." },
      { status: 500 }
    );
  }
}
