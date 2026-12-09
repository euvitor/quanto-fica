export interface RateLimiterOptions {
  windowMs: number;
  maxRequests: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAfterSeconds: number;
}

export interface RateLimiter {
  check: (key: string) => RateLimitResult;
  reset: () => void;
}

/**
 * Cria um rate limiter sliding-window em memória para proteção de rotas de API.
 * Em ambientes serverless multi-instância atua por instância (best-effort).
 */
export function createRateLimiter(options: RateLimiterOptions): RateLimiter {
  const { windowMs, maxRequests } = options;
  const buckets = new Map<string, number[]>();

  function pruneExpired(now: number) {
    if (buckets.size < 1000) return;
    const cutoff = now - windowMs;
    for (const [key, timestamps] of buckets.entries()) {
      const valid = timestamps.filter((ts) => ts > cutoff);
      if (valid.length === 0) {
        buckets.delete(key);
      } else {
        buckets.set(key, valid);
      }
    }
  }

  function check(key: string): RateLimitResult {
    const now = Date.now();
    const cutoff = now - windowMs;
    pruneExpired(now);

    const existing = buckets.get(key) ?? [];
    const recent = existing.filter((ts) => ts > cutoff);

    if (recent.length >= maxRequests) {
      const oldest = recent[0];
      const resetAfterSeconds = Math.max(
        1,
        Math.ceil((oldest + windowMs - now) / 1000),
      );
      buckets.set(key, recent);
      return {
        allowed: false,
        remaining: 0,
        resetAfterSeconds,
      };
    }

    recent.push(now);
    buckets.set(key, recent);
    const oldest = recent[0];
    const resetAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowMs - now) / 1000),
    );

    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - recent.length),
      resetAfterSeconds,
    };
  }

  function reset() {
    buckets.clear();
  }

  return { check, reset };
}

/**
 * Extrai uma chave estável de identificação do cliente para rate limiting,
 * priorizando o userId autenticado e usando o IP encaminhado como fallback.
 */
export function getRateLimitClientKey(
  request: Request,
  userId?: string,
): string {
  if (userId) {
    return `user:${userId}`;
  }
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) {
      return `ip:${firstIp}`;
    }
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return `ip:${realIp}`;
  }
  return "ip:anonymous";
}
