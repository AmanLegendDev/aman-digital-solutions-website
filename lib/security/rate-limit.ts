/**
 * Small in-memory sliding-window rate limiter.
 *
 * IMPORTANT: on serverless hosting every server instance has its own
 * memory, so this is a best-effort brake against naive scripts and
 * accidental floods, not a hard guarantee. For a hard limit, add a
 * Vercel Firewall rate-limit rule (no code needed) on the same paths.
 */

const buckets = new Map<string, number[]>();
const MAX_KEYS = 5000;

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { limited: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const recent = (buckets.get(key) ?? []).filter(
    (timestamp) => now - timestamp < windowMs
  );

  if (recent.length >= limit) {
    buckets.set(key, recent);

    return {
      limited: true,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((recent[0] + windowMs - now) / 1000)
      ),
    };
  }

  recent.push(now);
  buckets.set(key, recent);

  if (buckets.size > MAX_KEYS) {
    for (const [bucketKey, stamps] of buckets) {
      if (stamps.every((stamp) => now - stamp >= windowMs)) {
        buckets.delete(bucketKey);
      }
    }

    if (buckets.size > MAX_KEYS) {
      buckets.clear();
    }
  }

  return { limited: false, retryAfterSeconds: 0 };
}

export function resetRateLimit(key: string) {
  buckets.delete(key);
}

export function getClientIp(
  headers: Pick<Headers, "get"> | Record<string, unknown>
): string {
  const read = (name: string): string => {
    if (typeof (headers as Headers).get === "function") {
      return (headers as Headers).get(name) ?? "";
    }

    const value = (headers as Record<string, unknown>)[name];

    return typeof value === "string" ? value : "";
  };

  return (
    read("x-forwarded-for").split(",")[0]?.trim() ||
    read("x-real-ip").trim() ||
    "unknown"
  );
}

/** Name of the hidden honeypot field used by the public forms. */
export const HONEYPOT_FIELD = "hp_website";
