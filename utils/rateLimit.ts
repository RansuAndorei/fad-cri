import { NextResponse } from "next/server";

const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 30;

const rateLimitMap = new Map<string, { count: number; windowStart: number }>();

export const checkRateLimit = (
  key: string,
  options?: { windowMs?: number; maxRequests?: number },
) => {
  const windowMs = options?.windowMs ?? RATE_LIMIT_WINDOW_MS;
  const maxRequests = options?.maxRequests ?? RATE_LIMIT_MAX_REQUESTS;

  const now = Date.now();
  const entry = rateLimitMap.get(key);

  if (!entry || now - entry.windowStart > windowMs) {
    if (rateLimitMap.size >= 10_000) {
      for (const [storedKey, limit] of rateLimitMap) {
        if (now - limit.windowStart > windowMs) rateLimitMap.delete(storedKey);
      }
      if (rateLimitMap.size >= 10_000 && !entry) {
        return NextResponse.json({ error: "Too many requests" }, { status: 429 });
      }
    }
    rateLimitMap.set(key, { count: 1, windowStart: now });
    return null;
  }

  if (entry.count >= maxRequests) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  entry.count++;
  return null;
};
