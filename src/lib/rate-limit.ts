const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(
  request: Request,
  key: string,
  limit = 20,
  windowMs = 60_000
): { allowed: boolean; retryAfter: number } {
  if (process.env.NODE_ENV === "development") {
    return { allowed: true, retryAfter: 0 };
  }

  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  const bucketKey = `${key}:${ip}`;
  const now = Date.now();
  const current = buckets.get(bucketKey);

  if (!current || current.resetAt <= now) {
    buckets.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfter: 0 };
  }

  if (current.count >= limit) {
    return {
      allowed: false,
      retryAfter: Math.ceil((current.resetAt - now) / 1000),
    };
  }

  current.count += 1;
  return { allowed: true, retryAfter: 0 };
}
