// ==============================================================================
// DR's Coffee — Rate Limiting Utility
// File: lib/security/rate-limit.ts
// Provider-agnostic sliding-window rate limiter with memory eviction.
// ==============================================================================

interface RateLimitRecord {
  timestamps: number[];
}

const cache = new Map<string, RateLimitRecord>();
const CLEANUP_INTERVAL_MS = 60 * 1000;
let lastCleanup = Date.now();

function purgeExpired(windowMs: number) {
  const now = Date.now();
  if (now - lastCleanup < CLEANUP_INTERVAL_MS) return;
  lastCleanup = now;

  for (const [key, record] of cache.entries()) {
    record.timestamps = record.timestamps.filter((ts) => now - ts < windowMs);
    if (record.timestamps.length === 0) {
      cache.delete(key);
    }
  }
}

export interface RateLimitOptions {
  limit: number;
  windowSeconds: number;
}

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  resetSeconds: number;
}

/**
 * Check if a request from an identifier (e.g. client IP) exceeds the rate limit.
 */
export function checkRateLimit(
  identifier: string,
  options: RateLimitOptions
): RateLimitResult {
  const now = Date.now();
  const windowMs = options.windowSeconds * 1000;
  purgeExpired(windowMs);

  let record = cache.get(identifier);
  if (!record) {
    record = { timestamps: [] };
    cache.set(identifier, record);
  }

  // Filter timestamps within the current sliding window
  record.timestamps = record.timestamps.filter((ts) => now - ts < windowMs);

  if (record.timestamps.length >= options.limit) {
    const oldest = record.timestamps[0];
    const resetSeconds = Math.ceil((oldest + windowMs - now) / 1000);
    return {
      success: false,
      limit: options.limit,
      remaining: 0,
      resetSeconds: Math.max(1, resetSeconds),
    };
  }

  record.timestamps.push(now);
  return {
    success: true,
    limit: options.limit,
    remaining: options.limit - record.timestamps.length,
    resetSeconds: options.windowSeconds,
  };
}

/**
 * Extract client IP address from Next.js request headers.
 */
export function getClientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = headers.get('x-real-ip');
  if (realIp) {
    return realIp.trim();
  }
  return '127.0.0.1';
}

let warnedFallback = false;

/**
 * Durable, atomic PostgreSQL-backed rate limiter suitable for serverless deployments.
 * Falls back to the in-memory limiter ONLY if the rate_limit_buckets RPC is not yet
 * applied in the connected database (logs a warning once).
 */
export async function checkDurableRateLimit(
  identifier: string,
  options: RateLimitOptions
): Promise<RateLimitResult & { durable: boolean }> {
  try {
    const { getAdminClient } = await import('@/lib/supabase/admin');
    const adminClient = getAdminClient();
    const { data, error } = await adminClient.rpc('consume_rate_limit', {
      p_key: identifier,
      p_limit: options.limit,
      p_window_seconds: options.windowSeconds,
    });

    if (error || !data) {
      if (!warnedFallback) {
        warnedFallback = true;
        console.warn(
          '[rate-limit] consume_rate_limit RPC unavailable; falling back to in-memory limiter until migration is applied.'
        );
      }
      return { ...checkRateLimit(identifier, options), durable: false };
    }

    const res = data as {
      allowed?: boolean;
      remaining?: number;
      resetSeconds?: number;
    };

    return {
      success: Boolean(res.allowed),
      limit: options.limit,
      remaining: typeof res.remaining === 'number' ? res.remaining : 0,
      resetSeconds: typeof res.resetSeconds === 'number' ? res.resetSeconds : options.windowSeconds,
      durable: true,
    };
  } catch {
    if (!warnedFallback) {
      warnedFallback = true;
      console.warn(
        '[rate-limit] Durable limiter failed; falling back to in-memory limiter.'
      );
    }
    return { ...checkRateLimit(identifier, options), durable: false };
  }
}
