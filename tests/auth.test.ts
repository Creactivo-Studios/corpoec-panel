import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/users";
import {
  signSessionToken,
  verifySessionToken,
  type SessionPayload,
} from "@/lib/auth/session-crypto";
import {
  checkLoginRateLimit,
  clearFailedLogin,
  extractClientIp,
  recordFailedLogin,
  resetAllRateLimits,
} from "@/lib/auth/rate-limit";

const TEST_SECRET = "test-secret-with-at-least-32-characters-123456";

describe("Autenticación scrypt", () => {
  it("verifica contraseña correcta y rechaza contraseña incorrecta", () => {
    const stored = hashPassword("ClaveSegura#2026");
    expect(stored.startsWith("scrypt$")).toBe(true);
    expect(verifyPassword("ClaveSegura#2026", stored)).toBe(true);
    expect(verifyPassword("otra-clave", stored)).toBe(false);
    expect(verifyPassword("ClaveSegura#2026", "formato-invalido")).toBe(false);
  });
});

describe("Sesiones firmadas HMAC-SHA256", () => {
  it("firma y valida un token de sesión vigente", async () => {
    const payload: SessionPayload = {
      email: "robert@corpoec.com",
      name: "Robert",
      role: "admin",
      exp: Math.floor(Date.now() / 1000) + 3600,
    };
    const token = await signSessionToken(payload, TEST_SECRET);
    const verified = await verifySessionToken(token, TEST_SECRET);
    expect(verified).toEqual(payload);
  });

  it("rechaza tokens alterados o expirados", async () => {
    const validPayload: SessionPayload = {
      email: "miguel@corpoec.com",
      name: "Miguel",
      role: "admin",
      exp: Math.floor(Date.now() / 1000) + 3600,
    };
    const token = await signSessionToken(validPayload, TEST_SECRET);
    const tampered = `${token.slice(0, -3)}xxx`;
    expect(await verifySessionToken(tampered, TEST_SECRET)).toBeNull();
    expect(await verifySessionToken(token, "otro-secreto-distinto-1234567890")).toBeNull();

    const expiredToken = await signSessionToken(
      { ...validPayload, exp: Math.floor(Date.now() / 1000) - 10 },
      TEST_SECRET
    );
    expect(await verifySessionToken(expiredToken, TEST_SECRET)).toBeNull();
  });
});

describe("Rate limiting de /login por IP", () => {
  it("bloquea el intento 11 en 15 minutos sin afectar a otra IP", () => {
    resetAllRateLimits();
    const ipA = "201.232.119.10";
    const ipB = "201.232.119.20";

    for (let i = 0; i < 10; i++) {
      expect(checkLoginRateLimit(ipA).allowed).toBe(true);
      recordFailedLogin(ipA);
    }

    const blocked = checkLoginRateLimit(ipA);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
    expect(checkLoginRateLimit(ipB).allowed).toBe(true);

    clearFailedLogin(ipA);
    expect(checkLoginRateLimit(ipA).allowed).toBe(true);
  });

  it("extrae la IP cliente real desde X-Forwarded-For detrás de Caddy directo", () => {
    expect(extractClientIp("186.10.20.30")).toBe("186.10.20.30");
    expect(extractClientIp("10.0.0.1, 186.10.20.30")).toBe("186.10.20.30");
    expect(extractClientIp(null)).toBe("unknown");
  });
});
