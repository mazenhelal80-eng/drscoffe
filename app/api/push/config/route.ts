// ==============================================================================
// DR's Coffee — Public Web Push Configuration API
// File: app/api/push/config/route.ts
// Exposes ONLY readiness status and VAPID public key (never private key).
// ==============================================================================

import { NextResponse, connection } from "next/server";
import { getVapidPublicKey, isPushConfigured } from "@/lib/push/config";

export async function GET() {
  await connection();
  const configured = isPushConfigured();
  return NextResponse.json(
    {
      configured,
      vapidPublicKey: configured ? getVapidPublicKey() : null,
    },
    {
      headers: { "Cache-Control": "no-store" },
    }
  );
}
