import { describe, expect, it, vi } from "vitest";
import { executeWf01Trigger } from "@/lib/queries/control";

describe("Disparador WF-01 y bloqueo estricto de cuota Google Places", () => {
  it("bloquea en servidor cuando requests_used >= monthly_limit sin llamar a n8n", async () => {
    const fetchSpy = vi.fn();
    const res = await executeWf01Trigger(
      {
        rol: "cliente_objetivo",
        rubro: "Transporte de carga",
        ciudad: "Valencia",
        limite: 10,
      },
      {
        getQuota: async () => ({
          monthKey: "2026-12",
          requestsUsed: 950,
          monthlyLimit: 950,
        }),
        fetchFn: fetchSpy,
        formUrl: "http://n8n:5678/form/test",
      }
    );

    expect(res.ok).toBe(false);
    expect(res.code).toBe("QUOTA_EXCEEDED");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("envía POST con rol, rubro, ciudad y limite cuando hay cuota disponible", async () => {
    const fetchSpy = vi.fn(async () => new Response("OK", { status: 200 }));
    const res = await executeWf01Trigger(
      {
        rol: "proveedor_subcontrato",
        rubro: "Aire acondicionado industrial",
        ciudad: "Caracas",
        limite: 15,
      },
      {
        getQuota: async () => ({
          monthKey: "2026-12",
          requestsUsed: 42,
          monthlyLimit: 950,
        }),
        fetchFn: fetchSpy,
        formUrl: "http://n8n:5678/form/193fcc18-0942-476f-8c9a-209b3d1e9245",
      }
    );

    expect(res.ok).toBe(true);
    expect(res.code).toBe("COMPLETED");
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const [url, init] = fetchSpy.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(
      "http://n8n:5678/form/193fcc18-0942-476f-8c9a-209b3d1e9245"
    );
    expect(init.method).toBe("POST");
    const body = String(init.body ?? "");
    expect(body).toContain("rol=proveedor_subcontrato");
    expect(body).toContain("rubro=Aire+acondicionado+industrial");
    expect(body).toContain("ciudad=Caracas");
    expect(body).toContain("limite=15");
  });

  it("maneja AbortError tras 30s devolviendo estado IN_PROGRESS sin error fatal", async () => {
    const abortErr = new DOMException("The operation was aborted", "AbortError");
    const fetchSpy = vi.fn(async () => {
      throw abortErr;
    });

    const res = await executeWf01Trigger(
      {
        rol: "cliente_objetivo",
        rubro: "Logística",
        ciudad: "Maracay",
        limite: 10,
      },
      {
        getQuota: async () => ({
          monthKey: "2026-12",
          requestsUsed: 10,
          monthlyLimit: 950,
        }),
        fetchFn: fetchSpy,
        formUrl: "http://n8n:5678/form/test",
      }
    );

    expect(res.ok).toBe(true);
    expect(res.code).toBe("IN_PROGRESS");
  });

  it("rechaza inputs fuera de contrato Zod .strict() antes de consultar cuota o n8n", async () => {
    const quotaSpy = vi.fn();
    const fetchSpy = vi.fn();

    const res = await executeWf01Trigger(
      {
        rol: "cliente_objetivo",
        rubro: "Logística",
        ciudad: "Caracas",
        limite: 99,
        extra: "prohibido",
      },
      {
        getQuota: quotaSpy,
        fetchFn: fetchSpy,
        formUrl: "http://n8n:5678/form/test",
      }
    );

    expect(res.ok).toBe(false);
    expect(res.code).toBe("VALIDATION_ERROR");
    expect(quotaSpy).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
