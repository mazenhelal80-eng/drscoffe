// ==============================================================================
// DR's Coffee — Privacy-Safe First-Party Analytics Event Ingestion
// File: app/api/analytics/event/route.ts
// Uses random anonymous HttpOnly visitor/session cookies (no fingerprinting, no PII).
// Fails gracefully if the growth_events table migration has not been applied yet.
// ==============================================================================

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAdminClient } from "@/lib/supabase/admin";
import { checkDurableRateLimit, getClientIp } from "@/lib/security/rate-limit";
import {
  SESSION_COOKIE_NAME,
  VISITOR_COOKIE_NAME,
  generateOpaqueId,
  getRecognizedCustomer,
  getSessionCookieOptions,
  getVisitorCookieOptions,
} from "@/lib/security/customer-identity";

const CLIENT_ALLOWED_EVENTS = new Set([
  "page_view",
  "visit_start",
  "welcome_shown",
  "welcome_dismissed",
  "coupon_copied",
] as const);

type ClientEventType =
  | "page_view"
  | "visit_start"
  | "welcome_shown"
  | "welcome_dismissed"
  | "coupon_copied";

const BOT_UA_REGEX =
  /bot|crawler|spider|slurp|bingpreview|facebookexternalhit|whatsapp|telegrambot|uptimerobot|pingdom|statuscake|healthcheck|curl\/|wget\/|python-requests|go-http-client|headlesschrome/i;

function isLikelyBot(headers: Headers): boolean {
  const ua = headers.get("user-agent") || "";
  if (!ua.trim()) return true;
  return BOT_UA_REGEX.test(ua);
}

function sanitizePath(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim().slice(0, 200);
  if (!trimmed.startsWith("/")) return null;
  // Never track admin or API paths
  if (trimmed.startsWith("/admin") || trimmed.startsWith("/api")) return null;
  return trimmed.split("?")[0] || "/";
}

function sanitizeReferrerOrigin(raw: unknown): string | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.origin.slice(0, 120);
    }
    return null;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    // Exclude automated crawlers, bots, and health checks from storefront traffic KPIs
    if (isLikelyBot(request.headers)) {
      return NextResponse.json({ ok: true, ignored: "bot" });
    }

    const clientIp = getClientIp(request.headers);
    const rate = await checkDurableRateLimit(`analytics:${clientIp}`, {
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

    const eventType = typeof body.eventType === "string" ? body.eventType.trim() : "";
    if (!CLIENT_ALLOWED_EVENTS.has(eventType as ClientEventType)) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const path = sanitizePath(body.path);
    const referrerOrigin = sanitizeReferrerOrigin(body.referrer);

    const cookieStore = await cookies();
    const existingVid = cookieStore.get(VISITOR_COOKIE_NAME)?.value;
    const existingSid = cookieStore.get(SESSION_COOKIE_NAME)?.value;

    const isReturningVisitor = Boolean(existingVid);
    const isNewSession = !existingSid;
    const visitorId = existingVid || generateOpaqueId();
    const sessionId = existingSid || generateOpaqueId();

    const response = NextResponse.json({ ok: true });
    if (!existingVid) {
      response.cookies.set(VISITOR_COOKIE_NAME, visitorId, getVisitorCookieOptions());
    }
    response.cookies.set(SESSION_COOKIE_NAME, sessionId, getSessionCookieOptions());

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return response;
    }

    const recognized = await getRecognizedCustomer();
    const adminClient = getAdminClient();

    const eventsToInsert: Array<{
      event_type: ClientEventType;
      visitor_id: string;
      session_id: string;
      is_returning_visitor: boolean;
      customer_id: string | null;
      path: string | null;
      referrer_origin: string | null;
    }> = [];

    if (eventType === "page_view" && isNewSession) {
      eventsToInsert.push({
        event_type: "visit_start",
        visitor_id: visitorId,
        session_id: sessionId,
        is_returning_visitor: isReturningVisitor,
        customer_id: recognized?.customerId ?? null,
        path,
        referrer_origin: referrerOrigin,
      });
    }

    eventsToInsert.push({
      event_type: eventType as ClientEventType,
      visitor_id: visitorId,
      session_id: sessionId,
      is_returning_visitor: isReturningVisitor,
      customer_id: recognized?.customerId ?? null,
      path,
      referrer_origin: referrerOrigin,
    });

    await adminClient.from("growth_events").insert(eventsToInsert);

    return response;
  } catch {
    // Analytics must never break storefront UX
    return NextResponse.json({ ok: false });
  }
}
