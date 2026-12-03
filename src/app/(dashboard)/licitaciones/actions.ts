"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
import { queryB2b, withB2bTransaction } from "@/lib/db/b2b";
import {
  resolveClientOffer,
  selectWinningCotizacionInTx,
} from "@/lib/queries/licitaciones";
import {
  CotizacionUpsertSchema,
  LicitacionCreateSchema,
  LicitacionStatusSchema,
  SelectWinningCotizacionSchema,
} from "@/lib/validation/schemas";

export interface LicitacionActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}

export async function createLicitacionAction(
  raw: unknown
): Promise<LicitacionActionResult<{ id: string }>> {
  await requireSession();
  const parsed = LicitacionCreateSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos de licitación inválidos",
    };
  }

  const d = parsed.data;
  const res = await queryB2b<{ id: string }>(
    `INSERT INTO licitaciones (
      empresa_cliente_id, codigo_externo, titulo, rubro_requerido,
      descripcion_alcance, ejecucion_tipo, prioridad, fecha_limite,
      carpeta_adjuntos_url
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING id`,
    [
      d.empresa_cliente_id ?? null,
      d.codigo_externo ?? null,
      d.titulo,
      d.rubro_requerido,
      d.descripcion_alcance ?? null,
      d.ejecucion_tipo,
      d.prioridad,
      d.fecha_limite ?? null,
      d.carpeta_adjuntos_url ?? null,
    ]
  );

  const createdId = res.rows[0]?.id;
  if (!createdId) {
    return { ok: false, error: "No se pudo obtener el ID de la licitación" };
  }

  revalidatePath("/licitaciones");
  revalidatePath("/");
  return { ok: true, data: { id: createdId } };
}

export async function updateLicitacionStatusAction(
  raw: unknown
): Promise<LicitacionActionResult> {
  await requireSession();
  const parsed = LicitacionStatusSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Estado de licitación inválido" };
  }

  await queryB2b("UPDATE licitaciones SET estado = $1 WHERE id = $2", [
    parsed.data.estado,
    parsed.data.id,
  ]);

  revalidatePath("/licitaciones");
  revalidatePath(`/licitaciones/${parsed.data.id}`);
  revalidatePath("/");
  return { ok: true };
}

export async function upsertCotizacionAction(
  raw: unknown
): Promise<LicitacionActionResult> {
  await requireSession();
  const parsed = CotizacionUpsertSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos de cotización inválidos",
    };
  }

  const d = parsed.data;
  const finalOffer = resolveClientOffer(
    d.monto_costo_proveedor,
    d.margen_porcentaje,
    d.monto_oferta_cliente
  );

  await queryB2b(
    `INSERT INTO cotizaciones_proveedores (
      licitacion_id, empresa_proveedor_id, monto_costo_proveedor,
      margen_porcentaje, monto_oferta_cliente, tiempo_entrega_dias,
      estado, notas
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    ON CONFLICT (licitacion_id, empresa_proveedor_id)
    DO UPDATE SET
      monto_costo_proveedor = EXCLUDED.monto_costo_proveedor,
      margen_porcentaje = EXCLUDED.margen_porcentaje,
      monto_oferta_cliente = EXCLUDED.monto_oferta_cliente,
      tiempo_entrega_dias = EXCLUDED.tiempo_entrega_dias,
      estado = EXCLUDED.estado,
      notas = EXCLUDED.notas`,
    [
      d.licitacion_id,
      d.empresa_proveedor_id,
      d.monto_costo_proveedor ?? null,
      d.margen_porcentaje,
      finalOffer,
      d.tiempo_entrega_dias ?? null,
      d.estado,
      d.notas ?? null,
    ]
  );

  revalidatePath("/licitaciones");
  revalidatePath(`/licitaciones/${d.licitacion_id}`);
  return { ok: true };
}

export async function selectWinningCotizacionAction(
  raw: unknown
): Promise<LicitacionActionResult> {
  await requireSession();
  const parsed = SelectWinningCotizacionSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Identificadores inválidos para selección" };
  }

  try {
    await withB2bTransaction((client) =>
      selectWinningCotizacionInTx(client, parsed.data)
    );
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "No se pudo seleccionar la cotización ganadora",
    };
  }

  revalidatePath("/licitaciones");
  revalidatePath(`/licitaciones/${parsed.data.licitacion_id}`);
  revalidatePath("/");
  return { ok: true };
}
