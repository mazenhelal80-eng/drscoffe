// ==============================================================================
// DR's Coffee — Secure Customer Identity & Anonymous Visitor Cookie Service
// File: lib/security/customer-identity.ts
// Server-only HMAC-SHA256 signed persistent HttpOnly cookies.
// Never exposes raw customer IDs, phone numbers, or addresses to localStorage.
// ==============================================================================

import "server-only";
import crypto from "crypto";
import { cookies } from "next/headers";
import { getAdminClient } from "@/lib/supabase/admin";
import type { PublicCouponInfo } from "@/types/commerce";

export const CUSTOMER_COOKIE_NAME = "drs_cid";
export const VISITOR_COOKIE_NAME = "drs_vid";
export const SESSION_COOKIE_NAME = "drs_sid";

const CUSTOMER_MAX_AGE_SECONDS = 60 * 60 * 24 * 365; // 1 year
const VISITOR_MAX_AGE_SECONDS = 60 * 60 * 24 * 365; // 1 year
const SESSION_MAX_AGE_SECONDS = 60 * 30; // 30 minutes sliding

const COUPON_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

interface SignedCustomerPayload {
  cid: string; // customer UUID
  ver: number; // identity_token_version
  iat: number; // unix seconds
  exp: number; // unix seconds
}

function getSigningSecret(): string {
  const dedicated = process.env.CUSTOMER_SESSION_SECRET?.trim();
  if (dedicated && dedicated.length >= 16) return dedicated;

  // Domain-separated HMAC derivation fallback when dedicated secret isn't set yet.
  // Recommendation: configure CUSTOMER_SESSION_SECRET in Vercel Production env vars.
  const base = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (base) {
    return crypto
      .createHmac("sha256", base)
      .update("drs-coffee:customer-identity:v1")
      .digest("hex");
  }

  throw new Error("Missing CUSTOMER_SESSION_SECRET or server signing secret.");
}

function signPayload(data: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(data)
    .digest("base64url");
}

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Generates a cryptographically random, non-sequential welcome coupon code (DRS-XXXX-XXXX).
 */
export function generateCouponCode(prefix = "DRS"): string {
  const bytes = crypto.randomBytes(8);
  let raw = "";
  for (let i = 0; i < 8; i++) {
    raw += COUPON_ALPHABET[bytes[i] % COUPON_ALPHABET.length];
  }
  return `${prefix}-${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
}

/**
 * Creates an HMAC-SHA256 signed customer identity token.
 */
export function createCustomerIdentityToken(
  customerId: string,
  tokenVersion: number
): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const payload: SignedCustomerPayload = {
    cid: customerId,
    ver: tokenVersion,
    iat: nowSec,
    exp: nowSec + CUSTOMER_MAX_AGE_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = signPayload(encoded);
  return `${encoded}.${sig}`;
}

/**
 * Verifies a signed customer identity token in constant time.
 */
export function verifyCustomerIdentityToken(
  token: string | undefined | null
): SignedCustomerPayload | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  try {
    const expectedSig = signPayload(encoded);
    if (!timingSafeMatch(providedSig, expectedSig)) return null;

    const decoded = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as Partial<SignedCustomerPayload>;

    if (
      !decoded.cid ||
      typeof decoded.cid !== "string" ||
      typeof decoded.ver !== "number" ||
      typeof decoded.exp !== "number"
    ) {
      return null;
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (decoded.exp <= nowSec) return null;

    return {
      cid: decoded.cid,
      ver: decoded.ver,
      iat: typeof decoded.iat === "number" ? decoded.iat : nowSec,
      exp: decoded.exp,
    };
  } catch {
    return null;
  }
}

export function getCustomerCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: CUSTOMER_MAX_AGE_SECONDS,
  };
}

export function getVisitorCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: VISITOR_MAX_AGE_SECONDS,
  };
}

export function getSessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

export function generateOpaqueId(): string {
  return crypto.randomBytes(16).toString("base64url");
}

export interface RecognizedCustomer {
  customerId: string;
  fullName: string;
  phone: string;
  registeredAt: string;
  tokenVersion: number;
  welcomeCoupon: PublicCouponInfo | null;
}

/**
 * Resolves the recognized registered customer from the signed HttpOnly cookie.
 * Validates signature, expiration, token version, and soft-delete status against the DB.
 * Returns null if missing, tampered, revoked, or DB schema isn't migrated yet.
 */
export async function getRecognizedCustomer(): Promise<RecognizedCustomer | null> {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(CUSTOMER_COOKIE_NAME)?.value;
    const verified = verifyCustomerIdentityToken(rawToken);
    if (!verified) return null;

    const adminClient = getAdminClient();
    const { data: customer, error } = await adminClient
      .from("customers")
      .select("id, full_name, phone, registered_at, identity_token_version, deleted_at")
      .eq("id", verified.cid)
      .maybeSingle();

    if (
      error ||
      !customer ||
      customer.deleted_at ||
      !customer.registered_at ||
      customer.identity_token_version !== verified.ver
    ) {
      return null;
    }

    // Load welcome coupon status
    const { data: coupon } = await adminClient
      .from("coupons")
      .select(
        "id, code, kind, discount_type, discount_value, status, issued_at, expires_at, redeemed_at"
      )
      .eq("customer_id", customer.id)
      .eq("kind", "welcome")
      .maybeSingle();

    let welcomeCoupon: PublicCouponInfo | null = null;
    if (coupon) {
      let status = coupon.status;
      if (status === "issued" && new Date(coupon.expires_at).getTime() <= Date.now()) {
        status = "expired";
      }
      welcomeCoupon = {
        id: coupon.id,
        code: coupon.code,
        kind: coupon.kind,
        discountType: coupon.discount_type,
        discountValue: Number(coupon.discount_value),
        status,
        issuedAt: coupon.issued_at,
        expiresAt: coupon.expires_at,
        redeemedAt: coupon.redeemed_at,
      };
    }

    return {
      customerId: customer.id,
      fullName: customer.full_name,
      phone: customer.phone,
      registeredAt: customer.registered_at,
      tokenVersion: customer.identity_token_version,
      welcomeCoupon,
    };
  } catch {
    return null;
  }
}
