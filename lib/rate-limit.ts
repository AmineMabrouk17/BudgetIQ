import { createHash } from "node:crypto";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { logSecurityEvent } from "@/lib/security-log";

export type RateLimitResult = {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
  /** True when production has no shared limiter and memory fallback is off. */
  unavailable?: boolean;
};

type RateLimitOptions = {
  prefix: string;
  identifier: string;
  limit: number;
  window: number;
};

const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

const hasRedis = Boolean(redisUrl && redisToken);

const redisClient = hasRedis
  ? new Redis({ url: redisUrl!, token: redisToken! })
  : null;

const redisLimiters = new Map<string, Ratelimit>();

function getRedisLimiter({ prefix, limit, window }: RateLimitOptions): Ratelimit {
  const key = `${prefix}:${limit}:${window}`;
  let limiter = redisLimiters.get(key);
  if (!limiter) {
    limiter = new Ratelimit({
      redis: redisClient!,
      limiter: Ratelimit.slidingWindow(limit, `${window} s`),
      prefix: `budgetiq:${prefix}`,
    });
    redisLimiters.set(key, limiter);
  }
  return limiter;
}

const memoryBuckets = new Map<string, { count: number; reset: number }>();

function pruneMemoryBuckets(now: number): void {
  if (memoryBuckets.size < 5_000) return;
  for (const [key, bucket] of memoryBuckets) {
    if (bucket.reset <= now) memoryBuckets.delete(key);
  }
}

function memoryRateLimit({
  prefix,
  identifier,
  limit,
  window,
}: RateLimitOptions): RateLimitResult {
  const now = Date.now();
  const windowMs = window * 1000;
  const key = `${prefix}:${identifier}`;
  const current = memoryBuckets.get(key);
  const reset = now + windowMs;

  pruneMemoryBuckets(now);

  if (!current || current.reset <= now) {
    memoryBuckets.set(key, { count: 1, reset });
    return { success: true, limit, remaining: limit - 1, reset };
  }

  if (current.count >= limit) {
    return { success: false, limit, remaining: 0, reset: current.reset };
  }

  current.count += 1;
  return { success: true, limit, remaining: limit - current.count, reset };
}

/**
 * Rate limits by a hashed identifier so Redis keys and memory entries never
 * contain raw emails or IP addresses.
 */
function hashIdentifier(identifier: string): string {
  return createHash("sha256").update(identifier || "unknown").digest("hex");
}

export async function rateLimit(
  options: RateLimitOptions
): Promise<RateLimitResult> {
  const identifier = hashIdentifier(options.identifier);

  if (hasRedis && redisClient) {
    const result = await getRedisLimiter(options).limit(identifier);
    if (!result.success) {
      logSecurityEvent("rate_limit_exceeded", {
        prefix: options.prefix,
        limit: options.limit,
        window: options.window,
      });
    }
    return result;
  }

  // A per-process counter is not a real rate limit on serverless/multi-instance
  // deployments. Fail closed in production unless the operator explicitly
  // accepts single-instance semantics.
  const allowMemory =
    process.env.NODE_ENV !== "production" ||
    process.env.RATE_LIMIT_ALLOW_MEMORY === "1";

  if (!allowMemory) {
    logSecurityEvent("rate_limit_unavailable", { prefix: options.prefix });
    return {
      success: false,
      limit: options.limit,
      remaining: 0,
      reset: Date.now() + options.window * 1000,
      unavailable: true,
    };
  }

  const result = memoryRateLimit({ ...options, identifier });
  if (!result.success) {
    logSecurityEvent("rate_limit_exceeded", {
      prefix: options.prefix,
      limit: options.limit,
      window: options.window,
    });
  }
  return result;
}
