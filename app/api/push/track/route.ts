// ==============================================================================
// DR's Coffee — Signed Push Notification Click / Close Event Tracking API
// File: app/api/push/track/route.ts
// Verifies HMAC-signed trackToken so events cannot be forged for other customers.
// On verified click, also sets a tamper-proof HttpOnly attribution cookie (drs_attr)
// for verifiable campaign -> order attribution (7-day window).
// ==============================================================================

import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase/admin";
import { checkDurableRateLimit, getClientIp } from "@/lib/security/rate-limit";
import {
  ATTRIBUTION_COOKIE_NAME,
  createAttributionToken,
  getAttributionCookieOptions,
  verifyDeliveryTrackToken,
} from "@/lib/push/validation";

export async function POST(request: Request) {
  try {
    const clientIp = getClientIp(request.headers);
    const rate = await checkDurableRateLimit(`push_track:${clientIp}`, {
      limit: 60,
      windowSeconds: 60,
    });
    if (!rate.success) {
      return NextResponse.json({ ok: false }, { status: 429 });
    }

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const event = body.event === "clicked" || body.event === "closed" ? body.event : null;
    const verified = verifyDeliveryTrackToken(body.trackToken);
    if (!event || !verified) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const adminClient = getAdminClient();
    const nowIso = new Date().toISOString();

    if (event === "clicked") {
      // Only set clicked_at if not already clicked (idempotent unique click)
      await adminClient
        .from("notification_deliveries")
        .update({ status: "clicked", clicked_at: nowIso, updated_at: nowIso })
        .eq("id", verified.deliveryId)
        .eq("notification_id", verified.notificationId)
        .is("clicked_at", null);

      const { data: notif } = await adminClient
        .from("notifications")
        .select("id, campaign_id")
        .eq("id", verified.notificationId)
        .maybeSingle();

      const campaignId = notif?.campaign_id ?? null;

      if (campaignId) {
        // Recompute exact unique clicked deliveries for this notification
        const { count: uniqueClicks } = await adminClient
          .from("notification_deliveries")
          .select("id", { count: "exact", head: true })
          .eq("notification_id", verified.notificationId)
          .not("clicked_at", "is", null);

        await adminClient
          .from("campaigns")
          .update({
            clicked_count: uniqueClicks ?? 0,
            updated_at: nowIso,
          })
          .eq("id", campaignId);
      }

      const response = NextResponse.json({ ok: true });
      const attrToken = createAttributionToken({
        campaignId,
        notificationId: verified.notificationId,
        deliveryId: verified.deliveryId,
      });
      response.cookies.set(ATTRIBUTION_COOKIE_NAME, attrToken, getAttributionCookieOptions());
      return response;
    }

    await adminClient
      .from("notification_deliveries")
      .update({ status: "closed", closed_at: nowIso, updated_at: nowIso })
      .eq("id", verified.deliveryId)
      .eq("notification_id", verified.notificationId)
      .is("closed_at", null);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Push track error:", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
