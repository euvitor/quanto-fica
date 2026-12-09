import { NextResponse } from "next/server";
import {
  createRateLimiter,
  getRateLimitClientKey,
} from "./memory-rate-limiter";

export const simulationsRateLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 60,
});

export function enforceSimulationsRateLimit(
  request: Request,
  userId: string,
): NextResponse | null {
  const result = simulationsRateLimiter.check(
    getRateLimitClientKey(request, userId),
  );
  if (result.allowed) {
    return null;
  }
  return NextResponse.json(
    { error: "Muitas requisições. Tente novamente em instantes." },
    {
      status: 429,
      headers: {
        "Retry-After": String(result.resetAfterSeconds),
      },
    },
  );
}
