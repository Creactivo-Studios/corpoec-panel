import { afterEach, describe, expect, it } from "vitest";
import {
  computeResponseRate,
  getChatwootSummary,
} from "@/lib/queries/dashboard";

describe("Métricas de Dashboard y degradación Chatwoot", () => {
  const originalUrl = process.env.CHATWOOT_DATABASE_URL;

  afterEach(() => {
    if (originalUrl === undefined) {
      delete process.env.CHATWOOT_DATABASE_URL;
    } else {
      process.env.CHATWOOT_DATABASE_URL = originalUrl;
    }
  });

  it("calcula la tasa de respuesta manejando división por cero", () => {
    expect(computeResponseRate(0, 0)).toBe(0);
    expect(computeResponseRate(5, 20)).toBe(25);
    expect(computeResponseRate(7, 30)).toBe(23.3);
    expect(computeResponseRate(25, 20)).toBe(100);
  });

  it("degrada limpiamente cuando CHATWOOT_DATABASE_URL no está configurada", async () => {
    delete process.env.CHATWOOT_DATABASE_URL;
    const summary = await getChatwootSummary();
    expect(summary.connected).toBe(false);
    expect(summary.inboxes).toEqual([]);
    expect(summary.recentMessages).toEqual([]);
  });
});
