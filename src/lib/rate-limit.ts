import { NextRequest, NextResponse } from "next/server";

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const MAX_RATE_LIMIT_ENTRIES = 5000;

declare global {
  // Persist rate-limit buckets across Next.js dev hot reloads.
  // eslint-disable-next-line no-var
  var __assalmanRateLimitStore: Map<string, RateLimitEntry> | undefined;
}

function getStore(): Map<string, RateLimitEntry> {
  if (!globalThis.__assalmanRateLimitStore) {
    globalThis.__assalmanRateLimitStore = new Map<string, RateLimitEntry>();
  }
  return globalThis.__assalmanRateLimitStore;
}

function pruneStore(store: Map<string, RateLimitEntry>, now: number): void {
  for (const [key, entry] of store.entries()) {
    if (entry.resetAt <= now) {
      store.delete(key);
    }
  }
  while (store.size >= MAX_RATE_LIMIT_ENTRIES) {
    const oldestKey = store.keys().next().value;
    if (oldestKey === undefined) break;
    store.delete(oldestKey);
  }
}

function buildKey(bucket: string, key: string): string {
  return `${bucket}:${key}`;
}

/** Extracts the client IP address from reverse-proxy headers or falls back to "unknown". */
export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/** Checks and increments a fixed-window rate limit counter immediately. */
export function checkRateLimit(
  bucket: string,
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  const store = getStore();
  if (store.size >= MAX_RATE_LIMIT_ENTRIES) {
    pruneStore(store, now);
  }

  const compositeKey = buildKey(bucket, key);
  const existing = store.get(compositeKey);
  if (!existing || existing.resetAt <= now) {
    store.set(compositeKey, { count: 1, resetAt: now + windowMs });
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      retryAfterSeconds: Math.ceil(windowMs / 1000),
    };
  }

  if (existing.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.count),
    retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  };
}

/** Peeks at a rate limit bucket without incrementing (used for failed-login lockouts). */
export function peekRateLimit(
  bucket: string,
  key: string,
  limit: number
): RateLimitResult {
  const now = Date.now();
  const store = getStore();
  const compositeKey = buildKey(bucket, key);
  const existing = store.get(compositeKey);

  if (!existing || existing.resetAt <= now) {
    if (existing) store.delete(compositeKey);
    return { allowed: true, remaining: limit, retryAfterSeconds: 0 };
  }

  if (existing.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.count),
    retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  };
}

/** Records a hit into a rate limit bucket (e.g., on failed login). */
export function recordRateLimitHit(bucket: string, key: string, windowMs: number): void {
  const now = Date.now();
  const store = getStore();
  if (store.size >= MAX_RATE_LIMIT_ENTRIES) {
    pruneStore(store, now);
  }

  const compositeKey = buildKey(bucket, key);
  const existing = store.get(compositeKey);
  if (!existing || existing.resetAt <= now) {
    store.set(compositeKey, { count: 1, resetAt: now + windowMs });
    return;
  }
  existing.count += 1;
}

/** Clears a rate limit bucket (e.g., on successful login). */
export function clearRateLimit(bucket: string, key: string): void {
  const store = getStore();
  store.delete(buildKey(bucket, key));
}

export function rateLimitResponse(retryAfterSeconds: number, message: string): NextResponse {
  return NextResponse.json(
    { error: message },
    {
      status: 429,
      headers: {
        "Retry-After": String(Math.max(1, retryAfterSeconds)),
      },
    }
  );
}
