import { describe, expect, it, vi } from "vitest";
import {
  resolveClientOffer,
  selectWinningCotizacionInTx,
} from "@/lib/queries/licitaciones";
import {
  pauseFollowupInDb,
  reactivateFollowupInDb,
} from "@/lib/queries/outreach";

describe("Outreach y Licitaciones Etapa 2", () => {
  it("calcula monto_oferta_cliente automáticamente si no se sobreescribe manualmente", () => {
    expect(resolveClientOffer(1000, 20, null)).toBe(1200);
    expect(resolveClientOffer(2500.5, 15, undefined)).toBe(2875.58);
    expect(resolveClientOffer(1000, 20, 1350)).toBe(1350);
    expect(resolveClientOffer(null, 20, null)).toBeNull();
  });

  it("selecciona ganador en orden transaccional estricto sin tocar licitaciones ya adjudicadas/perdidas", async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const mockClient = {
      query: vi.fn(async (sql: string, params: unknown[]) => {
        calls.push({ sql, params });
        return { rows: [{ id: "cot-1" }], rowCount: 1 };
      }),
    };

    await selectWinningCotizacionInTx(mockClient, {
      licitacion_id: "lic-1",
      cotizacion_id: "cot-1",
    });

    expect(calls).toHaveLength(3);
    expect(calls[0]?.sql).toContain("SET estado = 'seleccionada'");
    expect(calls[0]?.params).toEqual(["cot-1", "lic-1"]);

    expect(calls[1]?.sql).toContain("SET estado = 'descartada'");
    expect(calls[1]?.sql).toContain("id <> $2");
    expect(calls[1]?.params).toEqual(["lic-1", "cot-1"]);

    expect(calls[2]?.sql).toContain("UPDATE licitaciones");
    expect(calls[2]?.sql).toContain("SET estado = 'oferta_enviada'");
    expect(calls[2]?.sql).toContain("'nueva', 'buscando_proveedores', 'cotizando'");
    expect(calls[2]?.params).toEqual(["lic-1"]);
  });

  it("aborta la selección de ganador si la cotización no pertenece a la licitación", async () => {
    const mockClient = {
      query: vi.fn(async () => ({ rows: [], rowCount: 0 })),
    };

    await expect(
      selectWinningCotizacionInTx(mockClient, {
        licitacion_id: "lic-1",
        cotizacion_id: "cot-ajena",
      })
    ).rejects.toThrow("Cotización no encontrada");
    expect(mockClient.query).toHaveBeenCalledTimes(1);
  });

  it("pausa y reactiva seguimientos mediante UPDATE sin borrar jamás interacciones_outreach", async () => {
    const executed: string[] = [];
    const mockClient = {
      query: vi.fn(async (sql: string) => {
        executed.push(sql);
        return { rows: [{ id: "int-1" }], rowCount: 1 };
      }),
    };

    await pauseFollowupInDb(mockClient, "11111111-1111-4111-8111-111111111111");
    const reactivated = await reactivateFollowupInDb(
      mockClient,
      "11111111-1111-4111-8111-111111111111"
    );

    expect(reactivated).toBe(true);
    expect(executed).toHaveLength(2);
    for (const sql of executed) {
      expect(sql.toUpperCase()).not.toContain("DELETE");
    }
    expect(executed[0]).toContain("SET proximo_seguimiento_at = NULL");
    expect(executed[1]).toContain("SET proximo_seguimiento_at = NOW()");
  });
});
