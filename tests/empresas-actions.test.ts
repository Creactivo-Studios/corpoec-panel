import { describe, expect, it, vi } from "vitest";
import {
  buildEmpresasWhere,
  formatEmpresasCsv,
  insertContactoInTx,
  type EmpresaRow,
} from "@/lib/queries/empresas";
import { EmpresaCreateSchema } from "@/lib/validation/schemas";

describe("Directorio /empresas: filtros SQL, CSV seguro y transacciones", () => {
  it("construye cláusulas WHERE 100% parametrizadas sin interpolación SQL", () => {
    const payload = "'; DROP TABLE empresas; --";
    const built = buildEmpresasWhere({
      q: payload,
      rol: "cliente_objetivo",
      estado: "enriquecido",
      rubro: "Logística",
      ciudad: "Caracas",
      canal: "con_correo",
    });

    expect(built.whereSql).not.toContain("DROP TABLE");
    expect(built.whereSql).toContain("$1");
    expect(built.params).toContain(`%${payload}%`);
    expect(built.params).toContain("cliente_objetivo");
    expect(built.params).toContain("enriquecido");
    expect(built.whereSql).toContain("email_compras");
  });

  it("aplica el criterio canónico WF-02 cuando canal = listos_wf02", () => {
    const built = buildEmpresasWhere({ canal: "listos_wf02" });
    expect(built.useWf02Cte).toBe(true);
    expect(built.whereSql).toContain(
      "e.id IN (SELECT empresa_id FROM candidatos WHERE"
    );
  });

  it("ignora valores inválidos de rol y estado en query params", () => {
    const built = buildEmpresasWhere({
      rol: "admin_fake",
      estado: "hacked",
    });
    expect(built.whereSql).toBe("");
    expect(built.params).toEqual([]);
  });

  it("genera CSV con BOM UTF-8 y neutraliza fórmulas maliciosas", () => {
    const rows: EmpresaRow[] = [
      {
        id: "11111111-1111-4111-8111-111111111111",
        nombre: '=HYPERLINK("http://evil.test","Cobrar")',
        rif_tax_id: "J-12345678-9",
        rol: "cliente_objetivo",
        rubro: "Flota",
        subrubro: null,
        ciudad: "Caracas",
        estado_region: "Distrito Capital",
        direccion: null,
        sitio_web: null,
        telefono_principal: null,
        whatsapp_e164: "+584141234567",
        email_principal: "info@ejemplo.com",
        email_compras: null,
        fuente_scrap: "manual",
        verificado: true,
        estado_pipeline: "enriquecido",
        potencial_flota: true,
        notas: "@cmd peligrosas",
        created_at: "2026-12-01T10:00:00.000Z",
        updated_at: "2026-12-01T10:00:00.000Z",
      },
    ];

    const csv = formatEmpresasCsv(rows);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain(`"'=HYPERLINK(""http://evil.test"",""Cobrar"")"`);
    expect(csv).toContain("'+584141234567");
    expect(csv).toContain("'@cmd peligrosas");
  });

  it("valida EmpresaCreateSchema con strings vacíos a null y .strict()", () => {
    const parsed = EmpresaCreateSchema.parse({
      nombre: "Transportes Orinoco",
      rubro: "Transporte pesado",
      rol: "cliente_objetivo",
      email_compras: "  ",
      email_principal: "",
      whatsapp_e164: "",
      verificado: true,
      potencial_flota: true,
    });
    expect(parsed.email_compras).toBeNull();
    expect(parsed.email_principal).toBeNull();
    expect(parsed.whatsapp_e164).toBeNull();

    expect(() =>
      EmpresaCreateSchema.parse({
        nombre: "Empresa",
        rubro: "Rubro",
        fuente_scrap: "google_maps",
      })
    ).toThrow();
  });

  it("desmarca otros contactos principales en la transacción antes de insertar uno principal", async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const mockClient = {
      query: vi.fn(async (sql: string, params: unknown[]) => {
        queries.push({ sql, params });
        return { rows: [{ id: "22222222-2222-4222-8222-222222222222" }] };
      }),
    };

    await insertContactoInTx(mockClient, {
      empresa_id: "11111111-1111-4111-8111-111111111111",
      nombre: "Carlos Pérez",
      cargo: "Gerente de Compras",
      email: "compras@orinoco.com",
      whatsapp_e164: "+584141112233",
      es_principal: true,
    });

    expect(queries).toHaveLength(2);
    expect(queries[0]?.sql).toContain("UPDATE contactos SET es_principal = FALSE");
    expect(queries[0]?.params).toEqual(["11111111-1111-4111-8111-111111111111"]);
    expect(queries[1]?.sql).toContain("INSERT INTO contactos");
  });
});
