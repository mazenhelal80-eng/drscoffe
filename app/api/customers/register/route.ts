// ==============================================================================
// DR's Coffee — Customer Registration API
// File: app/api/customers/register/route.ts
// Frictionless 3-field registration (full name, Egyptian mobile, address).
// Idempotent: issues exactly ONE 15% welcome coupon (30 days validity) per customer.
// Sets signed persistent HttpOnly cookie for returning-customer recognition.
// ==============================================================================

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAdminClient } from "@/lib/supabase/admin";
import { checkDurableRateLimit, getClientIp } from "@/lib/security/rate-limit";
import {
  CONSENT_VERSION,
  getFirstName,
  validateCustomerRegistrationInput,
} from "@/lib/validation/customer";
import {
  CUSTOMER_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  VISITOR_COOKIE_NAME,
  createCustomerIdentityToken,
  generateCouponCode,
  generateOpaqueId,
  getCustomerCookieOptions,
  getRecognizedCustomer,
  getSessionCookieOptions,
  getVisitorCookieOptions,
} from "@/lib/security/customer-identity";
import type { PublicCouponInfo } from "@/types/commerce";

interface RegisterRpcResult {
  customerId: string;
  fullName: string;
  identityTokenVersion: number;
  registeredAt: string;
  alreadyRegistered: boolean;
  wasExistingOrderCustomer: boolean;
  coupon: PublicCouponInfo;
}

const ALLOWED_SOURCES = new Set(["welcome_modal", "register_page", "returning_banner", "checkout"]);

export async function POST(request: Request) {
  try {
    const clientIp = getClientIp(request.headers);

    // 1. IP-based durable rate limit (10 attempts per 15 min)
    const ipLimit = await checkDurableRateLimit(`cust_reg_ip:${clientIp}`, {
      limit: 10,
      windowSeconds: 900,
    });
    if (!ipLimit.success) {
      return NextResponse.json(
        {
          error: "RATE_LIMIT_EXCEEDED",
          message: "تم تجاوز عدد المحاولات المسموح به. يرجى الانتظار قليلاً والمحاولة مرة أخرى.",
          resetSeconds: ipLimit.resetSeconds,
        },
        { status: 429 }
      );
    }

    // 2. Parse payload
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        { error: "INVALID_JSON", message: "صيغة البيانات غير صحيحة." },
        { status: 400 }
      );
    }

    const rawName = typeof body.fullName === "string" ? body.fullName : "";
    const rawPhone = typeof body.phone === "string" ? body.phone : "";
    const rawAddress = typeof body.address === "string" ? body.address : "";
    const marketingConsent = body.marketingConsent === true;
    const rawSource = typeof body.source === "string" ? body.source.trim() : "register_page";
    const source = ALLOWED_SOURCES.has(rawSource) ? rawSource : "register_page";

    // 3. Validate ONLY the 3 required fields
    const validation = validateCustomerRegistrationInput({
      fullName: rawName,
      phone: rawPhone,
      address: rawAddress,
    });

    if (!validation.valid) {
      const firstError =
        validation.errors.fullName ||
        validation.errors.phone ||
        validation.errors.address ||
        "يرجى مراجعة البيانات المدخلة.";
      return NextResponse.json(
        {
          error: "VALIDATION_ERROR",
          message: firstError,
          fieldErrors: validation.errors,
        },
        { status: 400 }
      );
    }

    // 4. Phone-based durable rate limit (5 attempts per 15 min)
    const phoneLimit = await checkDurableRateLimit(`cust_reg_phone:${validation.normalized.phone}`, {
      limit: 5,
      windowSeconds: 900,
    });
    if (!phoneLimit.success) {
      return NextResponse.json(
        {
          error: "RATE_LIMIT_EXCEEDED",
          message: "تم إرسال محاولات متعددة لهذا الرقم. يرجى الانتظار بضع دقائق.",
          resetSeconds: phoneLimit.resetSeconds,
        },
        { status: 429 }
      );
    }

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json(
        {
          error: "SERVICE_UNAVAILABLE",
          message: "الخدمة غير متاحة حالياً. يرجى المحاولة لاحقاً.",
        },
        { status: 503 }
      );
    }

    // 5. Execute idempotent registration RPC (retries once if random coupon code collides)
    const adminClient = getAdminClient();
    let rpcResult: RegisterRpcResult | null = null;
    let lastError: { code?: string; message?: string } | null = null;

    for (let attempt = 0; attempt < 3; attempt++) {
      const candidateCode = generateCouponCode("DRS");
      const { data, error } = await adminClient.rpc("register_customer_v1", {
        p_full_name: validation.normalized.fullName,
        p_phone: validation.normalized.phone,
        p_address: validation.normalized.address,
        p_source: source,
        p_marketing_consent: marketingConsent,
        p_consent_version: CONSENT_VERSION,
        p_coupon_code: candidateCode,
      });

      if (!error && data) {
        rpcResult = data as unknown as RegisterRpcResult;
        break;
      }

      lastError = error;
      // Retry only on unique code collision
      if (error?.code !== "23505" || !String(error?.message || "").includes("code")) {
        break;
      }
    }

    if (!rpcResult) {
      console.error("register_customer_v1 failed:", lastError?.code, lastError?.message);
      if (lastError?.message?.includes("INVALID_PHONE")) {
        return NextResponse.json(
          { error: "INVALID_PHONE", message: "رقم الموبايل المصري غير صحيح." },
          { status: 400 }
        );
      }
      if (lastError?.message?.includes("INVALID_NAME")) {
        return NextResponse.json(
          { error: "INVALID_NAME", message: "يرجى إدخال اسم صحيح (3 أحرف على الأقل)." },
          { status: 400 }
        );
      }
      if (lastError?.message?.includes("INVALID_ADDRESS")) {
        return NextResponse.json(
          { error: "INVALID_ADDRESS", message: "يرجى إدخال عنوان واضح (5 أحرف على الأقل)." },
          { status: 400 }
        );
      }
      return NextResponse.json(
        {
          error: "REGISTRATION_FAILED",
          message: "تعذّر إتمام التسجيل حالياً. يرجى المحاولة مرة أخرى بعد قليل.",
        },
        { status: 503 }
      );
    }

    // 6. Security check for already-registered phone numbers (no account/coupon takeover without OTP)
    if (rpcResult.alreadyRegistered) {
      const existingSession = await getRecognizedCustomer();
      const isVerifiedSameBrowser =
        Boolean(existingSession) && existingSession?.customerId === rpcResult.customerId;

      if (!isVerifiedSameBrowser) {
        // NEVER issue drs_cid cookie, NEVER leak coupon code or private profile info
        return NextResponse.json(
          {
            success: true,
            alreadyRegistered: true,
            requiresExistingSession: true,
            message:
              "هذا الرقم مسجّل لدينا بالفعل. إذا كنت قد سجّلت من نفس المتصفح سيظهر لك خصمك تلقائياً، وللمساعدة يمكنك التواصل مع الفرع.",
          },
          { status: 200 }
        );
      }
    }

    // 7. Track privacy-safe registration_completed event (only on first registration)
    const cookieStore = await cookies();
    let visitorId = cookieStore.get(VISITOR_COOKIE_NAME)?.value;
    let sessionId = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const isNewVisitor = !visitorId;
    if (!visitorId) visitorId = generateOpaqueId();
    if (!sessionId) sessionId = generateOpaqueId();

    if (!rpcResult.alreadyRegistered) {
      try {
        await adminClient.from("growth_events").insert({
          event_type: "registration_completed",
          visitor_id: visitorId,
          session_id: sessionId,
          is_returning_visitor: !isNewVisitor,
          customer_id: rpcResult.customerId,
          coupon_id: rpcResult.coupon.id,
          path: source === "register_page" ? "/register" : "/",
        });
      } catch {
        // Non-blocking analytics
      }
    }

    // 8. Build response with signed persistent HttpOnly customer identity cookie
    const response = NextResponse.json(
      {
        success: true,
        alreadyRegistered: rpcResult.alreadyRegistered,
        requiresExistingSession: false,
        wasExistingOrderCustomer: rpcResult.wasExistingOrderCustomer,
        customer: {
          firstName: getFirstName(rpcResult.fullName),
          registeredAt: rpcResult.registeredAt,
        },
        coupon: rpcResult.coupon,
      },
      { status: rpcResult.alreadyRegistered ? 200 : 201 }
    );

    const token = createCustomerIdentityToken(
      rpcResult.customerId,
      rpcResult.identityTokenVersion || 1
    );
    response.cookies.set(CUSTOMER_COOKIE_NAME, token, getCustomerCookieOptions());
    if (isNewVisitor) {
      response.cookies.set(VISITOR_COOKIE_NAME, visitorId, getVisitorCookieOptions());
    }
    response.cookies.set(SESSION_COOKIE_NAME, sessionId, getSessionCookieOptions());

    return response;
  } catch (err) {
    console.error("Unhandled registration error:", err);
    return NextResponse.json(
      {
        error: "INTERNAL_ERROR",
        message: "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.",
      },
      { status: 500 }
    );
  }
}
