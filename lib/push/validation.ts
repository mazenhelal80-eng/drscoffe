// ==============================================================================
// DR's Coffee — Push Subscription, Payload & Anti-Open-Redirect Validation
// File: lib/push/validation.ts
// Also provides HMAC-signed delivery tracking tokens so click/close events
// cannot be forged for other customers.
// ==============================================================================

import crypto from "crypto";

export type PushPlatform = "android" | "ios" | "desktop" | "unknown";
export type NotificationType = "test" | "welcome" | "offer" | "order_update" | "campaign";

const ALLOWED_PLATFORMS = new Set<PushPlatform>(["android", "ios", "desktop", "unknown"]);
const ALLOWED_TYPES = new Set<NotificationType>([
  "test",
  "welcome",
  "offer",
  "order_update",
  "campaign",
]);

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^169\.254\./,
  /^::1$/,
  /^\[::1\]$/,
  /\.local$/i,
  /\.internal$/i,
];

/**
 * Strictly validates that a target URL is a safe relative same-origin path.
 * Blocks open redirects (`https://evil.com`, `//evil.com`, `javascript:`, `data:`).
 */
export function sanitizeTargetUrl(raw: unknown): { valid: boolean; url: string } {
  if (typeof raw !== "string") return { valid: true, url: "/" };
  const trimmed = raw.trim();
  if (!trimmed) return { valid: true, url: "/" };
  if (trimmed.length > 200) return { valid: false, url: "/" };

  // Must start with single "/" and NOT "//" or "/\"
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return { valid: false, url: "/" };
  }

  // Block protocol smuggling or control characters
  if (/[\r\n\t\0]/.test(trimmed) || /^[a-z]+:/i.test(trimmed)) {
    return { valid: false, url: "/" };
  }

  // Never redirect customers to /admin or /api
  if (trimmed.startsWith("/admin") || trimmed.startsWith("/api")) {
    return { valid: false, url: "/" };
  }

  return { valid: true, url: trimmed };
}

/**
 * Validates a Web Push subscription endpoint (must be public HTTPS, non-private host).
 */
export function validatePushEndpoint(endpoint: unknown): { valid: boolean; reason?: string } {
  if (typeof endpoint !== "string") return { valid: false, reason: "missing_endpoint" };
  const trimmed = endpoint.trim();
  if (trimmed.length < 20 || trimmed.length > 2048) {
    return { valid: false, reason: "invalid_length" };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, reason: "invalid_url" };
  }

  if (parsed.protocol !== "https:") {
    return { valid: false, reason: "https_required" };
  }

  if (PRIVATE_HOST_PATTERNS.some((re) => re.test(parsed.hostname))) {
    return { valid: false, reason: "private_host_blocked" };
  }

  return { valid: true };
}

export interface ValidatedSubscriptionInput {
  endpoint: string;
  p256dh: string;
  auth: string;
  platform: PushPlatform;
  browser: string | null;
  deviceLabel: string | null;
}

export function validatePushSubscriptionInput(
  body: Record<string, unknown>
): { valid: true; data: ValidatedSubscriptionInput } | { valid: false; message: string } {
  const sub =
    typeof body.subscription === "object" && body.subscription !== null
      ? (body.subscription as Record<string, unknown>)
      : body;

  const endpoint = typeof sub.endpoint === "string" ? sub.endpoint.trim() : "";
  const epCheck = validatePushEndpoint(endpoint);
  if (!epCheck.valid) {
    return { valid: false, message: "رابط اشتراك الإشعارات غير صالح." };
  }

  const keys =
    typeof sub.keys === "object" && sub.keys !== null
      ? (sub.keys as Record<string, unknown>)
      : {};
  const p256dh = typeof keys.p256dh === "string" ? keys.p256dh.trim() : "";
  const auth = typeof keys.auth === "string" ? keys.auth.trim() : "";

  if (!/^[A-Za-z0-9\-_=]{20,256}$/.test(p256dh) || !/^[A-Za-z0-9\-_=]{8,128}$/.test(auth)) {
    return { valid: false, message: "مفاتيح تشفير الإشعارات غير صالحة." };
  }

  // Cryptographically validate p256dh (65-byte uncompressed point on prime256v1) & auth (16 bytes)
  try {
    const p256dhBuf = Buffer.from(p256dh, "base64url");
    const authBuf = Buffer.from(auth, "base64url");
    if (p256dhBuf.length !== 65 || p256dhBuf[0] !== 0x04) {
      return {
        valid: false,
        message: "مفتاح تشفير المتصفح (p256dh) غير مطابق لمعيار P-256.",
      };
    }
    if (authBuf.length !== 16) {
      return {
        valid: false,
        message: "مفتاح المصادقة (auth) غير صالح (يجب أن يكون 16 بايت).",
      };
    }
    const testEcdh = crypto.createECDH("prime256v1");
    testEcdh.generateKeys();
    testEcdh.computeSecret(p256dhBuf);
  } catch {
    return {
      valid: false,
      message: "مفتاح تشفير اشتراك المتصفح غير صالح لمنحنى P-256.",
    };
  }

  const rawPlatform = typeof body.platform === "string" ? body.platform.trim().toLowerCase() : "unknown";
  const platform: PushPlatform = ALLOWED_PLATFORMS.has(rawPlatform as PushPlatform)
    ? (rawPlatform as PushPlatform)
    : "unknown";

  const browser =
    typeof body.browser === "string"
      ? body.browser.trim().replace(/[^a-zA-Z0-9\s._-]/g, "").slice(0, 40) || null
      : null;

  const deviceLabel =
    typeof body.deviceLabel === "string"
      ? body.deviceLabel.trim().replace(/[\r\n\t\0]/g, "").slice(0, 80) || null
      : null;

  return {
    valid: true,
    data: { endpoint, p256dh, auth, platform, browser, deviceLabel },
  };
}

export interface ValidatedNotificationPayload {
  title: string;
  body: string;
  targetUrl: string;
  iconUrl: string;
  badgeUrl: string;
  imageUrl: string | null;
  notificationType: NotificationType;
}

export function validateNotificationPayload(
  input: Record<string, unknown>
): { valid: true; data: ValidatedNotificationPayload } | { valid: false; message: string } {
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const body = typeof input.body === "string" ? input.body.trim() : "";

  if (title.length < 2 || title.length > 80) {
    return { valid: false, message: "عنوان الإشعار يجب أن يكون بين 2 و80 حرفاً." };
  }
  if (body.length < 2 || body.length > 240) {
    return { valid: false, message: "نص الإشعار يجب أن يكون بين 2 و240 حرفاً." };
  }

  const targetCheck = sanitizeTargetUrl(input.targetUrl);
  if (!targetCheck.valid) {
    return {
      valid: false,
      message: "الرابط المستهدف غير مسموح به. يجب أن يكون مساراً داخلياً يبدأ بـ / (مثل /shop أو /drinks).",
    };
  }

  let imageUrl: string | null = null;
  if (typeof input.imageUrl === "string" && input.imageUrl.trim()) {
    const imgCheck = sanitizeTargetUrl(input.imageUrl);
    if (!imgCheck.valid) {
      return { valid: false, message: "رابط صورة الإشعار يجب أن يكون مساراً داخلياً آمناً." };
    }
    imageUrl = imgCheck.url;
  }

  const rawType = typeof input.notificationType === "string" ? input.notificationType.trim() : "test";
  const notificationType: NotificationType = ALLOWED_TYPES.has(rawType as NotificationType)
    ? (rawType as NotificationType)
    : "test";

  return {
    valid: true,
    data: {
      title,
      body,
      targetUrl: targetCheck.url,
      iconUrl: "/icons/icon-192x192.png",
      badgeUrl: "/icons/icon-192x192.png",
      imageUrl,
      notificationType,
    },
  };
}

// ---------------------------------------------------------------------------
// HMAC-signed delivery tracking token (prevents forged click/close analytics)
// ---------------------------------------------------------------------------
function getTrackSecret(): string {
  const base =
    process.env.CUSTOMER_SESSION_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    "fallback-dev-only-key";
  return crypto
    .createHmac("sha256", base)
    .update("drs-coffee:push-track:v1")
    .digest("hex");
}

export function createDeliveryTrackToken(deliveryId: string, notificationId: string): string {
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30; // 30 days
  const payload = Buffer.from(
    JSON.stringify({ did: deliveryId, nid: notificationId, exp }),
    "utf8"
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getTrackSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyDeliveryTrackToken(
  token: unknown
): { deliveryId: string; notificationId: string } | null {
  if (typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;

  try {
    const expected = crypto
      .createHmac("sha256", getTrackSecret())
      .update(payload)
      .digest("base64url");
    const a = Buffer.from(sig, "utf8");
    const b = Buffer.from(expected, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      did?: string;
      nid?: string;
      exp?: number;
    };
    if (!decoded.did || !decoded.nid || typeof decoded.exp !== "number") return null;
    if (decoded.exp <= Math.floor(Date.now() / 1000)) return null;

    return { deliveryId: decoded.did, notificationId: decoded.nid };
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// HMAC-signed Campaign Attribution Cookie (7-day window, tamper-proof)
// Set on verified push notification click; attached to order on checkout.
// ---------------------------------------------------------------------------
export const ATTRIBUTION_COOKIE_NAME = "drs_attr";
const ATTRIBUTION_WINDOW_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface AttributionPayload {
  campaignId: string | null;
  notificationId: string;
  deliveryId: string;
  clickedAt: number;
}

export function createAttributionToken(params: {
  campaignId: string | null;
  notificationId: string;
  deliveryId: string;
}): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const exp = nowSec + ATTRIBUTION_WINDOW_SECONDS;
  const payload = Buffer.from(
    JSON.stringify({
      cid: params.campaignId || null,
      nid: params.notificationId,
      did: params.deliveryId,
      iat: nowSec,
      exp,
    }),
    "utf8"
  ).toString("base64url");

  const sig = crypto
    .createHmac("sha256", getTrackSecret())
    .update(`attr:${payload}`)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyAttributionToken(token: unknown): AttributionPayload | null {
  if (typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;

  try {
    const expected = crypto
      .createHmac("sha256", getTrackSecret())
      .update(`attr:${payload}`)
      .digest("base64url");
    const a = Buffer.from(sig, "utf8");
    const b = Buffer.from(expected, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      cid?: string | null;
      nid?: string;
      did?: string;
      iat?: number;
      exp?: number;
    };
    if (!decoded.nid || !decoded.did || typeof decoded.exp !== "number") return null;
    if (decoded.exp <= Math.floor(Date.now() / 1000)) return null;

    return {
      campaignId: typeof decoded.cid === "string" && decoded.cid ? decoded.cid : null,
      notificationId: decoded.nid,
      deliveryId: decoded.did,
      clickedAt: typeof decoded.iat === "number" ? decoded.iat : Math.floor(Date.now() / 1000),
    };
  } catch {
    return null;
  }
}

export function getAttributionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: ATTRIBUTION_WINDOW_SECONDS,
  };
}
