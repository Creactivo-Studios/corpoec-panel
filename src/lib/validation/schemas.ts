import { z } from "zod";

export const ROLES_EMPRESA = [
  "cliente_objetivo",
  "proveedor_subcontrato",
  "ambos",
] as const;

export const PIPELINE_STATES = [
  "nuevo",
  "enriquecido",
  "contactado",
  "interesado",
  "registro_proveedor",
  "homologado",
  "descartado",
] as const;

export const LICITACION_EJECUCION = [
  "directa_medanos",
  "subcontratada",
] as const;

export const LICITACION_PRIORIDADES = ["alta", "media", "baja"] as const;

export const LICITACION_ESTADOS = [
  "nueva",
  "buscando_proveedores",
  "cotizando",
  "oferta_enviada",
  "adjudicada",
  "perdida",
] as const;

export const COTIZACION_ESTADOS = [
  "solicitada",
  "recibida",
  "seleccionada",
  "descartada",
] as const;

export const OUTREACH_CANALES = ["email", "whatsapp"] as const;
export const OUTREACH_DIRECCIONES = ["saliente", "entrante"] as const;
export const OUTREACH_ESTADOS = [
  "enviado",
  "entregado",
  "leido",
  "respondido",
  "rebotado",
  "fallido",
] as const;

const emptyToNull = (value: unknown): unknown => {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed === "" ? null : trimmed;
  }
  return value;
};

const optionalNullableString = (max: number) =>
  z.preprocess(emptyToNull, z.string().max(max).nullable().optional());

const optionalNullableEmail = z.preprocess(
  emptyToNull,
  z.string().email("Correo inválido").max(255).nullable().optional()
);

const optionalNullableUrl = z.preprocess(
  emptyToNull,
  z
    .string()
    .max(500)
    .refine(
      (v) => /^https?:\/\//i.test(v),
      "La URL debe comenzar por http:// o https://"
    )
    .nullable()
    .optional()
);

const optionalNullableWhatsapp = z.preprocess(
  emptyToNull,
  z
    .string()
    .regex(/^\+\d{10,15}$/, "Usa formato E.164 (ej. +584141234567)")
    .nullable()
    .optional()
);

export const LoginSchema = z
  .object({
    email: z.string().trim().email("Correo inválido").max(255),
    password: z.string().min(6, "Contraseña requerida").max(200),
  })
  .strict();

export const EmpresaCreateSchema = z
  .object({
    nombre: z.string().trim().min(2, "Nombre requerido").max(200),
    rif_tax_id: optionalNullableString(60),
    rol: z.enum(ROLES_EMPRESA).default("cliente_objetivo"),
    rubro: z.string().trim().min(2, "Rubro requerido").max(160),
    subrubro: optionalNullableString(160),
    ciudad: optionalNullableString(120),
    estado_region: optionalNullableString(120),
    direccion: optionalNullableString(400),
    sitio_web: optionalNullableUrl,
    telefono_principal: optionalNullableString(60),
    whatsapp_e164: optionalNullableWhatsapp,
    email_principal: optionalNullableEmail,
    email_compras: optionalNullableEmail,
    verificado: z.boolean().default(false),
    estado_pipeline: z.enum(PIPELINE_STATES).default("nuevo"),
    potencial_flota: z.boolean().default(false),
    notas: optionalNullableString(2000),
  })
  .strict();

export const EmpresaUpdateSchema = z
  .object({
    id: z.string().uuid("ID de empresa inválido"),
    nombre: z.string().trim().min(2).max(200).optional(),
    rif_tax_id: optionalNullableString(60),
    rol: z.enum(ROLES_EMPRESA).optional(),
    rubro: z.string().trim().min(2).max(160).optional(),
    subrubro: optionalNullableString(160),
    ciudad: optionalNullableString(120),
    estado_region: optionalNullableString(120),
    direccion: optionalNullableString(400),
    sitio_web: optionalNullableUrl,
    telefono_principal: optionalNullableString(60),
    whatsapp_e164: optionalNullableWhatsapp,
    email_principal: optionalNullableEmail,
    email_compras: optionalNullableEmail,
    verificado: z.boolean().optional(),
    estado_pipeline: z.enum(PIPELINE_STATES).optional(),
    potencial_flota: z.boolean().optional(),
    notas: optionalNullableString(2000),
  })
  .strict();

export const ContactoCreateSchema = z
  .object({
    empresa_id: z.string().uuid(),
    nombre: z.string().trim().min(2, "Nombre requerido").max(160),
    cargo: optionalNullableString(120),
    email: optionalNullableEmail,
    whatsapp_e164: optionalNullableWhatsapp,
    es_principal: z.boolean().default(false),
  })
  .strict();

export const ContactoDeleteSchema = z
  .object({
    id: z.string().uuid(),
    empresa_id: z.string().uuid(),
  })
  .strict();

export const LicitacionCreateSchema = z
  .object({
    empresa_cliente_id: z.preprocess(
      emptyToNull,
      z.string().uuid().nullable().optional()
    ),
    codigo_externo: optionalNullableString(100),
    titulo: z.string().trim().min(3, "Título requerido").max(240),
    rubro_requerido: z.string().trim().min(2, "Rubro requerido").max(160),
    descripcion_alcance: optionalNullableString(4000),
    ejecucion_tipo: z.enum(LICITACION_EJECUCION).default("subcontratada"),
    prioridad: z.enum(LICITACION_PRIORIDADES).default("media"),
    fecha_limite: z.preprocess(
      emptyToNull,
      z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}/)).nullable().optional()
    ),
    carpeta_adjuntos_url: optionalNullableUrl,
  })
  .strict();

export const LicitacionStatusSchema = z
  .object({
    id: z.string().uuid(),
    estado: z.enum(LICITACION_ESTADOS),
  })
  .strict();

export const CotizacionUpsertSchema = z
  .object({
    licitacion_id: z.string().uuid(),
    empresa_proveedor_id: z.string().uuid(),
    monto_costo_proveedor: z.coerce.number().nonnegative().nullable().optional(),
    margen_porcentaje: z.coerce.number().min(0).max(500).default(20),
    monto_oferta_cliente: z.coerce.number().nonnegative().nullable().optional(),
    tiempo_entrega_dias: z.coerce.number().int().min(0).max(3650).nullable().optional(),
    estado: z.enum(COTIZACION_ESTADOS).default("recibida"),
    notas: optionalNullableString(1500),
  })
  .strict();

export const SelectWinningCotizacionSchema = z
  .object({
    licitacion_id: z.string().uuid(),
    cotizacion_id: z.string().uuid(),
  })
  .strict();

export const Wf01TriggerSchema = z
  .object({
    rol: z.enum(["cliente_objetivo", "proveedor_subcontrato"]),
    rubro: z.string().trim().min(2, "Indica un rubro").max(120),
    ciudad: z.string().trim().min(2, "Indica una ciudad").max(120),
    limite: z.coerce.number().int().min(1).max(20).default(10),
  })
  .strict();

export const EmpresaIdSchema = z
  .object({
    empresa_id: z.string().uuid(),
  })
  .strict();

export function calculateClientOffer(
  cost: number,
  marginPercent: number
): number {
  return Math.round(cost * (1 + marginPercent / 100) * 100) / 100;
}
