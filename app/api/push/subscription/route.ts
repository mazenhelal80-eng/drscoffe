// ==============================================================================
// DR's Coffee — Customer Push Subscription Management API
// File: app/api/push/subscription/route.ts
// Strictly bound to Phase 1 signed HttpOnly customer identity cookie (drs_cid).
// Never trusts a browser-supplied customer_id. Never leaks endpoint or keys.
// ==============================================================================

import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase/admin";
import { getRecognizedCustomer } from "@/lib/security/customer-identity";
import { checkDurableRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { isPushConfigured } from "@/lib/push/config";
import { validatePushEndpoint, validatePushSubscriptionInput } from "@/lib/push/validation";
import { isStrictUuid } from "@/lib/validation/customer";

export async function GET() {
  try {
    const customer = await getRecognizedCustomer();
    if (!customer) {
      return NextResponse.json(
        {
          recognized: false,
          configured: isPushConfigured(),
          hasActiveSubscription: false,
          devices: [],
        },
        { headers: { "Cache-Control": "no-store, private" } }
      );
    }

    const adminClient = getAdminClient();
    const { data, error } = await adminClient
      .from("push_subscriptions")
      .select("id, platform, browser, device_label, status, created_at, updated_at, last_success_at")
      .eq("customer_id", customer.customerId)
      .eq("status", "active")
      .order("updated_at", { ascending: false });

    if (error) {
      return NextResponse.json(
        {
          recognized: true,
          configured: isPushConfigured(),
          schemaReady: false,
          hasActiveSubscription: false,
          devices: [],
        },
        { headers: { "Cache-Control": "no-store, private" } }
      );
    }

    const devices = (data || []).map((d) => ({
      id: d.id,
      platform: d.platform,
      browser: d.browser,
      deviceLabel: d.device_label,
      status: d.status,
      createdAt: d.created_at,
      lastSuccessAt: d.last_success_at,
    }));

    return NextResponse.json(
      {
        recognized: true,
        configured: isPushConfigured(),
        schemaReady: true,
        hasActiveSubscription: devices.length > 0,
        devices,
      },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch {
    return NextResponse.json(
      {
        recognized: false,
        configured: isPushConfigured(),
        hasActiveSubscription: false,
        devices: [],
      },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  }
}

export async function POST(request: Request) {
  try {
    if (!isPushConfigured()) {
      return NextResponse.json(
        {
          error: "PUSH_NOT_CONFIGURED",
          message: "خدمة الإشعارات غير مفعّلة على الخادم حالياً.",
        },
        { status: 503 }
      );
    }

    const customer = await getRecognizedCustomer();
    if (!customer) {
      return NextResponse.json(
        {
          error: "UNAUTHORIZED",
          message: "يرجى التسجيل أولاً لتفعيل إشعارات العروض على حسابك.",
        },
        { status: 401 }
      );
    }

    const clientIp = getClientIp(request.headers);
    const rate = await checkDurableRateLimit(`push_sub:${customer.customerId}:${clientIp}`, {
      limit: 15,
      windowSeconds: 600,
    });
    if (!rate.success) {
      return NextResponse.json(
        {
          error: "RATE_LIMIT_EXCEEDED",
          message: "تم تجاوز عدد المحاولات المسموح به. يرجى المحاولة لاحقاً.",
        },
        { status: 429 }
      );
    }

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        { error: "INVALID_JSON", message: "صيغة البيانات غير صحيحة." },
        { status: 400 }
      );
    }

    const validated = validatePushSubscriptionInput(body);
    if (!validated.valid) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", message: validated.message },
        { status: 400 }
      );
    }

    const adminClient = getAdminClient();
    const { data, error } = await adminClient.rpc("upsert_push_subscription_v1", {
      p_customer_id: customer.customerId,
      p_endpoint: validated.data.endpoint,
      p_p256dh: validated.data.p256dh,
      p_auth: validated.data.auth,
      p_platform: validated.data.platform,
      p_browser: validated.data.browser,
      p_device_label: validated.data.deviceLabel,
    });

    if (error || !data) {
      console.error("upsert_push_subscription_v1 error:", error?.code);
      return NextResponse.json(
        {
          error: "SUBSCRIPTION_SAVE_FAILED",
          message: "تعذّر حفظ اشتراك الإشعارات حالياً. يرجى المحاولة لاحقاً.",
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        subscription: data,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Push subscribe unhandled error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "حدث خطأ غير متوقع." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const customer = await getRecognizedCustomer();
    if (!customer) {
      return NextResponse.json(
        { error: "UNAUTHORIZED", message: "غير مصرح بهذه العملية." },
        { status: 401 }
      );
    }

    const clientIp = getClientIp(request.headers);
    const rate = await checkDurableRateLimit(`push_unsub:${customer.customerId}:${clientIp}`, {
      limit: 20,
      windowSeconds: 600,
    });
    if (!rate.success) {
      return NextResponse.json(
        { error: "RATE_LIMIT_EXCEEDED", message: "تم تجاوز عدد المحاولات المسموح به." },
        { status: 429 }
      );
    }

    let body: Record<string, unknown> = {};
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      body = {};
    }

    const subscriptionId =
      typeof body.subscriptionId === "string" ? body.subscriptionId.trim() : "";
    const endpoint = typeof body.endpoint === "string" ? body.endpoint.trim() : "";

    const adminClient = getAdminClient();
    const nowIso = new Date().toISOString();

    // Always scope strictly to customer.customerId — a customer can NEVER revoke another customer's device
    let query = adminClient
      .from("push_subscriptions")
      .update({
        status: "revoked",
        revoked_at: nowIso,
        updated_at: nowIso,
      })
      .eq("customer_id", customer.customerId)
      .eq("status", "active");

    if (subscriptionId) {
      if (!isStrictUuid(subscriptionId)) {
        return NextResponse.json(
          { error: "INVALID_ID", message: "معرّف الاشتراك غير صالح." },
          { status: 400 }
        );
      }
      query = query.eq("id", subscriptionId);
    } else if (endpoint) {
      if (!validatePushEndpoint(endpoint).valid) {
        return NextResponse.json(
          { error: "INVALID_ENDPOINT", message: "رابط الاشتراك غير صالح." },
          { status: 400 }
        );
      }
      query = query.eq("endpoint", endpoint);
    } else {
      return NextResponse.json(
        { error: "MISSING_TARGET", message: "يرجى تحديد الاشتراك المراد إلغاؤه." },
        { status: 400 }
      );
    }

    const { data, error } = await query.select("id");
    if (error) {
      return NextResponse.json(
        { error: "UNSUBSCRIBE_FAILED", message: "تعذّر إلغاء الاشتراك حالياً." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      revokedCount: (data || []).length,
    });
  } catch {
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "حدث خطأ غير متوقع." },
      { status: 500 }
    );
  }
}
