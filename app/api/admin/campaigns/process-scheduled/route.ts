// ==============================================================================
// DR's Coffee — Durable Scheduled Campaign Worker Endpoint
// File: app/api/admin/campaigns/process-scheduled/route.ts
// Vercel Cron / external worker compatible: uses PostgreSQL claim_due_campaigns_v1
// (FOR UPDATE SKIP LOCKED) and bounded executeCampaignBatch.
// Authorized via Bearer CRON_SECRET / KEEP_ALIVE_SECRET OR super_admin session.
// ==============================================================================

import crypto from "crypto";
import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/security/auth";
import { isPushConfigured } from "@/lib/push/config";
import { executeCampaignBatch, type CampaignBatchResult } from "@/lib/push/engine";

function hasValidCronSecret(request: Request): boolean {
  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) return false;

  const allowedSecrets = [
    process.env.CRON_SECRET?.trim(),
    process.env.KEEP_ALIVE_SECRET?.trim(),
  ].filter((s): s is string => Boolean(s && s.length >= 8));

  for (const secret of allowedSecrets) {
    const a = Buffer.from(token, "utf8");
    const b = Buffer.from(secret, "utf8");
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return true;
    }
  }
  return false;
}

export async function GET(request: Request) {
  return POST(request);
}

export async function POST(request: Request) {
  try {
    const isCron = hasValidCronSecret(request);
    if (!isCron) {
      try {
        await requireAdmin(["super_admin", "store_manager"]);
      } catch {
        return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
      }
    }

    if (!isPushConfigured()) {
      return NextResponse.json(
        { error: "PUSH_NOT_CONFIGURED", message: "VAPID keys not configured." },
        { status: 503 }
      );
    }

    const adminClient = getAdminClient();
    const workerId = `worker_${crypto.randomBytes(6).toString("hex")}`;

    const { data: claimed, error: claimErr } = await adminClient.rpc(
      "claim_due_campaigns_v1",
      {
        p_worker_id: workerId,
        p_limit: 5,
        p_lock_timeout_minutes: 15,
      }
    );

    if (claimErr) {
      console.error("claim_due_campaigns_v1 error:", claimErr.message);
      return NextResponse.json({ error: "CLAIM_FAILED" }, { status: 500 });
    }

    const ids = Array.isArray(claimed)
      ? claimed.filter((x): x is string => typeof x === "string")
      : [];

    const results: CampaignBatchResult[] = [];
    for (const campaignId of ids) {
      const res = await executeCampaignBatch({
        campaignId,
        workerId,
      });
      results.push(res);
    }

    return NextResponse.json({
      success: true,
      workerId,
      claimedCount: ids.length,
      results,
    });
  } catch (err) {
    console.error("Process scheduled campaigns error:", err);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
