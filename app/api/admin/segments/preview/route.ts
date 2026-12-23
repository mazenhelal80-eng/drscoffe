// ==============================================================================
// DR's Coffee — Admin Audience Segment Live Preview API
// File: app/api/admin/segments/preview/route.ts
// Evaluates real database records for selected segment rules (AND / OR).
// Returns eligible counts, device counts, exclusion reasons, and masked-phone sample.
// Restricted to super_admin and store_manager.
// ==============================================================================

import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/security/auth";
import { checkDurableRateLimit, getClientIp } from "@/lib/security/rate-limit";
import {
  evaluateSegmentAudience,
  sanitizeSegmentLogic,
  sanitizeSegmentRules,
} from "@/lib/campaigns/segments";

export async function POST(request: Request) {
  try {
    try {
      await requireAdmin(["super_admin", "store_manager"]);
    } catch {
      return NextResponse.json(
        { error: "FORBIDDEN", message: "معاينة شرائح العملاء متاحة للمدير العام ومدير المتجر فقط." },
        { status: 403 }
      );
    }

    const clientIp = getClientIp(request.headers);
    const rate = await checkDurableRateLimit(`admin_seg_preview:${clientIp}`, {
      limit: 60,
      windowSeconds: 60,
    });
    if (!rate.success) {
      return NextResponse.json(
        { error: "RATE_LIMIT_EXCEEDED", message: "محاولات كثيرة. انتظر قليلاً." },
        { status: 429 }
      );
    }

    let body: Record<string, unknown> = {};
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
    }

    const rules = sanitizeSegmentRules(body.rules);
    const logic = sanitizeSegmentLogic(body.logic);
    const evaluated = await evaluateSegmentAudience({ rules, logic });

    return NextResponse.json({
      success: true,
      rules,
      logic,
      preview: evaluated.preview,
    });
  } catch (err) {
    console.error("Segment preview error:", err);
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "تعذّر حساب شريحة الجمهور حالياً." },
      { status: 500 }
    );
  }
}
