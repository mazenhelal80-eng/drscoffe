// ==============================================================================
// DR's Coffee — Secure Supabase Keep-Alive & Health Endpoint
// File: app/api/health/supabase/route.ts
// Read-only minimal-permission query (anon key + RLS) protected by KEEP_ALIVE_SECRET
// (and optional CRON_SECRET for Vercel Hobby daily fallback cron).
// ==============================================================================

import crypto from "crypto";
import { NextResponse, connection } from "next/server";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

const QUERY_TIMEOUT_MS = 8000;

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
};

function safeCompare(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function extractRequestSecret(request: Request): string | null {
  const authHeader = request.headers.get("authorization");
  if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }

  const customHeader = request.headers.get("x-keep-alive-secret")?.trim();
  if (customHeader) return customHeader;

  return null;
}

function logHealthCheck(entry: {
  timestamp: string;
  ok: boolean;
  durationMs: number;
  errorCategory?: string;
  caller?: string;
}) {
  const line = JSON.stringify({
    event: "supabase_keep_alive",
    ...entry,
  });
  if (entry.ok) {
    console.info(line);
  } else {
    console.error(line);
  }
}

export async function GET(request: Request) {
  await connection();
  const startedAt = Date.now();
  const timestamp = new Date().toISOString();

  // 1. Validate secret configuration (fail closed if unconfigured)
  const keepAliveSecret = process.env.KEEP_ALIVE_SECRET?.trim() || "";
  const vercelCronSecret = process.env.CRON_SECRET?.trim() || "";

  if (!keepAliveSecret && !vercelCronSecret) {
    const durationMs = Date.now() - startedAt;
    logHealthCheck({
      timestamp,
      ok: false,
      durationMs,
      errorCategory: "MISCONFIGURED_SECRET",
    });
    return NextResponse.json(
      {
        ok: false,
        timestamp,
        durationMs,
        errorCategory: "MISCONFIGURED_SECRET",
      },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  // 2. Authenticate incoming request using timing-safe comparison
  const providedSecret = extractRequestSecret(request);
  let caller: "external-cron" | "vercel-cron" | null = null;

  if (providedSecret) {
    if (keepAliveSecret && safeCompare(providedSecret, keepAliveSecret)) {
      caller = "external-cron";
    } else if (vercelCronSecret && safeCompare(providedSecret, vercelCronSecret)) {
      caller = "vercel-cron";
    }
  }

  if (!caller) {
    const durationMs = Date.now() - startedAt;
    logHealthCheck({
      timestamp,
      ok: false,
      durationMs,
      errorCategory: "UNAUTHORIZED",
    });
    return NextResponse.json(
      {
        ok: false,
        timestamp,
        errorCategory: "UNAUTHORIZED",
      },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  // 3. Verify minimal public Supabase configuration (anon key only — respects RLS)
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!supabaseUrl || !supabaseAnonKey) {
    const durationMs = Date.now() - startedAt;
    logHealthCheck({
      timestamp,
      ok: false,
      durationMs,
      errorCategory: "DATABASE_NOT_CONFIGURED",
      caller,
    });
    return NextResponse.json(
      {
        ok: false,
        timestamp,
        durationMs,
        errorCategory: "DATABASE_NOT_CONFIGURED",
      },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  // 4. Execute lightweight read-only query with timeout (never modifies data)
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), QUERY_TIMEOUT_MS);

  try {
    const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
      global: {
        fetch: (input, init) => fetch(input, { ...init, signal: controller.signal }),
      },
    });

    const { error } = await supabase
      .from("products")
      .select("id")
      .limit(1);

    clearTimeout(timeoutId);
    const durationMs = Date.now() - startedAt;

    if (error) {
      logHealthCheck({
        timestamp,
        ok: false,
        durationMs,
        errorCategory: "DATABASE_QUERY_ERROR",
        caller,
      });
      return NextResponse.json(
        {
          ok: false,
          timestamp,
          durationMs,
          errorCategory: "DATABASE_QUERY_ERROR",
        },
        { status: 503, headers: NO_STORE_HEADERS }
      );
    }

    logHealthCheck({
      timestamp,
      ok: true,
      durationMs,
      caller,
    });

    return NextResponse.json(
      {
        ok: true,
        status: "healthy",
        timestamp,
        durationMs,
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (err: unknown) {
    clearTimeout(timeoutId);
    const durationMs = Date.now() - startedAt;
    const isTimeout = err instanceof Error && err.name === "AbortError";
    const errorCategory = isTimeout ? "DATABASE_TIMEOUT" : "DATABASE_UNREACHABLE";

    logHealthCheck({
      timestamp,
      ok: false,
      durationMs,
      errorCategory,
      caller,
    });

    return NextResponse.json(
      {
        ok: false,
        timestamp,
        durationMs,
        errorCategory,
      },
      { status: isTimeout ? 504 : 503, headers: NO_STORE_HEADERS }
    );
  }
}
