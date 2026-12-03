import { describe, expect, it } from "vitest";
import { escapeCsvCell } from "@/lib/utils";
import {
  ContactoCreateSchema,
  CotizacionUpsertSchema,
  EmpresaCreateSchema,
  EmpresaUpdateSchema,
  LicitacionCreateSchema,
  Wf01TriggerSchema,
  calculateClientOffer,
} from "@/lib/validation/schemas";
import { WF02_CANDIDATES_CTE, WF02_ELIGIBLE_WHERE } from "@/lib/db/wf02-query";

describe("escapeCsvCell", () => {
  it("neutraliza fórmulas peligrosas con prefijo de comilla simple", () => {
    expect(escapeCsvCell("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(escapeCsvCell("=HYPERLINK(\"http://x\",\"click\")")).toBe(
      "\"'=HYPERLINK(\"\"http://x\"\",\"\"click\"\")\""
    );
    expect(escapeCsvCell("+SUM(A1:A2)")).toBe("'+SUM(A1:A2)");
    expect(escapeCsvCell("-100")).toBe("'-100");
    expect(escapeCsvCell("@import")).toBe("'@import");
  });

  it("escapa comas y comillas dobles estándar", () => {
    expect(escapeCsvCell('Empresa "A", C.A.')).toBe('"Empresa ""A"", C.A."');
    expect(escapeCsvCell(null)).toBe("");
  });
});

describe("Esquemas Zod .strict()", () => {
  it("rechaza propiedades extra en EmpresaUpdateSchema", () => {
    const res = EmpresaUpdateSchema.safeParse({
      id: "11111111-1111-4111-8111-111111111111",
      nombre: "Gettford Venezuela",
      injectedField: "hack",
    });
    expect(res.success).toBe(false);
  });

  it("normaliza strings vacíos a null en correos y whatsapp", () => {
    const res = EmpresaUpdateSchema.parse({
      id: "11111111-1111-4111-8111-111111111111",
      email_compras: "",
      email_principal: "   ",
      whatsapp_e164: "",
      sitio_web: "",
    });
    expect(res.email_compras).toBeNull();
    expect(res.email_principal).toBeNull();
    expect(res.whatsapp_e164).toBeNull();
    expect(res.sitio_web).toBeNull();
  });

  it("valida creación de empresa manual y rechaza estados inválidos", () => {
    const ok = EmpresaCreateSchema.safeParse({
      nombre: "Transporte Industrial Centro",
      rol: "cliente_objetivo",
      rubro: "transporte de carga",
      ciudad: "Valencia",
      email_compras: "compras@centro.com",
      whatsapp_e164: "+584141234567",
      estado_pipeline: "enriquecido",
      verificado: true,
      potencial_flota: true,
    });
    expect(ok.success).toBe(true);

    const bad = EmpresaCreateSchema.safeParse({
      nombre: "Empresa X",
      rol: "cliente_objetivo",
      rubro: "logistica",
      estado_pipeline: "invalido",
    });
    expect(bad.success).toBe(false);
  });

  it("valida Wf01TriggerSchema bloqueando límites fuera de 1..20", () => {
    expect(
      Wf01TriggerSchema.safeParse({
        rol: "cliente_objetivo",
        rubro: "distribuidora alimentos",
        ciudad: "Valencia",
        limite: 15,
      }).success
    ).toBe(true);
    expect(
      Wf01TriggerSchema.safeParse({
        rol: "cliente_objetivo",
        rubro: "alimentos",
        ciudad: "Valencia",
        limite: 25,
      }).success
    ).toBe(false);
  });

  it("valida contacto, licitación y cálculo de oferta al cliente", () => {
    expect(
      ContactoCreateSchema.safeParse({
        empresa_id: "11111111-1111-4111-8111-111111111111",
        nombre: "Carlos Pérez",
        cargo: "Gerente de Compras",
        email: "carlos@empresa.com",
        es_principal: true,
      }).success
    ).toBe(true);

    expect(
      LicitacionCreateSchema.safeParse({
        titulo: "Restauración cavas térmicas",
        rubro_requerido: "cavas termicas",
        ejecucion_tipo: "subcontratada",
        prioridad: "alta",
      }).success
    ).toBe(true);

    expect(
      CotizacionUpsertSchema.safeParse({
        licitacion_id: "11111111-1111-4111-8111-111111111111",
        empresa_proveedor_id: "22222222-2222-4222-8222-222222222222",
        monto_costo_proveedor: 1000,
        margen_porcentaje: 20,
        tiempo_entrega_dias: 7,
      }).success
    ).toBe(true);

    expect(calculateClientOffer(1000, 20)).toBe(1200);
    expect(calculateClientOffer(1234.56, 17.5)).toBe(1450.61);
  });

  it("expone la consulta canónica WF-02 con filtro móvil venezolano y campaña activa", () => {
    expect(WF02_CANDIDATES_CTE).toContain("etapa1_mantenimiento_medanos");
    expect(WF02_CANDIDATES_CTE).toContain("412|414|416|422|424|426");
    expect(WF02_ELIGIBLE_WHERE).toContain("ya_respondio");
  });
});
