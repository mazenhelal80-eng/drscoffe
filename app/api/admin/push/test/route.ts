// ==============================================================================
// DR's Coffee — Admin Test Notification Sending API
// File: app/api/admin/push/test/route.ts
// Restricted to super_admin and store_manager (blocks branch_tablet).
// Never exposes subscription endpoints or keys in responses or logs.
// ==============================================================================

import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/security/auth";
import { checkDurableRateLimit } from "@/lib/security/rate-limit";
import { isPushConfigured } from "@/lib/push/config";
import { validateNotificationPayload } from "@/lib/push/validation";
import { sendNotificationToCustomer } from "@/lib/push/engine";
import { isStrictUuid } from "@/lib/validation/customer";

export async function POST(request: Request) {
  try {
    let adminUser;
    try {
      adminUser = await requireAdmin(["super_admin", "store_manager"]);
    } catch {
      return NextResponse.json(
        { error: "FORBIDDEN", message: "إرسال إشعارات الاختبار متاح للمدير العام ومدير المتجر فقط." },
        { status: 403 }
      );
    }

    if (!isPushConfigured()) {
      return NextResponse.json(
        {
          error: "PUSH_NOT_CONFIGURED",
          message:
            "إعدادات VAPID غير مضبوطة في متغيرات البيئة (VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT).",
        },
        { status: 503 }
      );
    }

    const rate = await checkDurableRateLimit(`admin_push_test:${adminUser.userId}`, {
      limit: 10,
      windowSeconds: 300,
    });
    if (!rate.success) {
      return NextResponse.json(
        {
          error: "RATE_LIMIT_EXCEEDED",
          message: "تم تجاوز الحد الأقصى لإشعارات الاختبار. يرجى الانتظار بضع دقائق.",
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

    const customerId = typeof body.customerId === "string" ? body.customerId.trim() : "";
    if (!isStrictUuid(customerId)) {
      return NextResponse.json(
        { error: "INVALID_CUSTOMER_ID", message: "يرجى اختيار عميل صالح لإرسال إشعار الاختبار." },
        { status: 400 }
      );
    }

    const payloadCheck = validateNotificationPayload({
      title: body.title,
      body: body.body,
      targetUrl: body.targetUrl ?? "/",
      imageUrl: body.imageUrl,
      notificationType: "test",
    });

    if (!payloadCheck.valid) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", message: payloadCheck.message },
        { status: 400 }
      );
    }

    const subscriptionId =
      typeof body.subscriptionId === "string" && isStrictUuid(body.subscriptionId.trim())
        ? body.subscriptionId.trim()
        : null;

    const idempotencyKey =
      typeof body.idempotencyKey === "string" && body.idempotencyKey.trim().length >= 8
        ? body.idempotencyKey.trim().slice(0, 80)
        : null;

    const result = await sendNotificationToCustomer({
      customerId,
      subscriptionId,
      payload: payloadCheck.data,
      createdByUserId: adminUser.userId,
      idempotencyKey,
    });

    return NextResponse.json({
      success: true,
      result,
      message:
        result.acceptedByPushService > 0
          ? `تم قبول الإشعار من خدمة الدفع لـ ${result.acceptedByPushService} من أصل ${result.totalTargets} جهاز.`
          : "لم تقبل خدمة الدفع الإشعار لأي جهاز. راجع حالات الفشل أدناه.",
    });
  } catch (err: unknown) {
    const code = err instanceof Error ? err.message : "INTERNAL_ERROR";
    if (code === "NO_ACTIVE_SUBSCRIPTIONS") {
      return NextResponse.json(
        { error: code, message: "لا توجد اشتراكات إشعارات نشطة لهذا العميل حالياً." },
        { status: 404 }
      );
    }
    if (code === "PUSH_NOT_CONFIGURED") {
      return NextResponse.json(
        { error: code, message: "إعدادات VAPID غير مضبوطة." },
        { status: 503 }
      );
    }
    console.error("Admin test push error:", code);
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "تعذّر إرسال إشعار الاختبار حالياً." },
      { status: 500 }
    );
  }
}
