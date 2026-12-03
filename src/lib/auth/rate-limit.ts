const MAX_ATTEMPTS = 10;
const WINDOW_MS = 15 * 60 * 1000;

interface RateEntry {
  count: number;
  resetAt: number;
}

declare global {
  var __corpoecLoginLimits: Map<string, RateEntry> | undefined;
}

function getStore(): Map<string, RateEntry> {
  if (!globalThis.__corpoecLoginLimits) {
    globalThis.__corpoecLoginLimits = new Map<string, RateEntry>();
  }
  return globalThis.__corpoecLoginLimits;
}

export function extractClientIp(forwardedFor: string | null): string {
  if (!forwardedFor) return "unknown";
  const parts = forwardedFor
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  return parts[parts.length - 1] ?? "unknown";
}

export function checkLoginRateLimit(
  ip: string,
  now = Date.now()
): { allowed: boolean; retryAfterSec: number } {
  const store = getStore();
  const entry = store.get(ip);
  if (!entry || entry.resetAt <= now) {
    if (entry) store.delete(ip);
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= MAX_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function recordFailedLogin(ip: string, now = Date.now()): void {
  const store = getStore();
  const entry = store.get(ip);
  if (!entry || entry.resetAt <= now) {
    store.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return;
  }
  entry.count += 1;
  store.set(ip, entry);
}

export function clearFailedLogin(ip: string): void {
  getStore().delete(ip);
}

export function resetAllRateLimits(): void {
  getStore().clear();
}
