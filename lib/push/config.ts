// ==============================================================================
// DR's Coffee — Server-Only VAPID Configuration & Graceful Readiness Check
// File: lib/push/config.ts
// Never exposes VAPID_PRIVATE_KEY to client bundles or logs.
// ==============================================================================

import "server-only";

export interface VapidConfig {
  publicKey: string;
  privateKey: string;
  subject: string;
}

export function getVapidPublicKey(): string | null {
  const pub = (
    process.env.VAPID_PUBLIC_KEY ||
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ||
    ""
  ).trim();
  return pub.length >= 20 ? pub : null;
}

export function getVapidConfig(): VapidConfig | null {
  const publicKey = getVapidPublicKey();
  const privateKey = (process.env.VAPID_PRIVATE_KEY || "").trim();
  const subject = (process.env.VAPID_SUBJECT || "").trim();

  if (!publicKey || privateKey.length < 20) return null;
  if (!subject.startsWith("mailto:") && !subject.startsWith("https://")) return null;

  return { publicKey, privateKey, subject };
}

export function isPushConfigured(): boolean {
  return getVapidConfig() !== null;
}
