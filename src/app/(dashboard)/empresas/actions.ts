"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
import { queryB2b, withB2bTransaction } from "@/lib/db/b2b";
import { insertContactoInTx } from "@/lib/queries/empresas";
import {
  ContactoCreateSchema,
  ContactoDeleteSchema,
  EmpresaCreateSchema,
  EmpresaIdSchema,
  EmpresaUpdateSchema,
} from "@/lib/validation/schemas";

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}

const UPDATABLE_COLUMNS = [
  "nombre",
  "rif_tax_id",
  "rol",
  "rubro",
  "subrubro",
  "ciudad",
  "estado_region",
  "direccion",
  "sitio_web",
  "telefono_principal",
  "whatsapp_e164",
  "email_principal",
  "email_compras",
  "verificado",
  "estado_pipeline",
  "potencial_flota",
  "notas",
] as const;

export async function createEmpresaAction(
  raw: unknown
): Promise<ActionResult<{ id: string }>> {
  await requireSession();
  const parsed = EmpresaCreateSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos de empresa inválidos",
    };
  }

  const d = parsed.data;
  const res = await queryB2b<{ id: string }>(
    `INSERT INTO empresas (
      nombre, rif_tax_id, rol, rubro, subrubro, ciudad, estado_region,
      direccion, sitio_web, telefono_principal, whatsapp_e164,
      email_principal, email_compras, fuente_scrap, verificado,
      estado_pipeline, potencial_flota, notas
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7,
      $8, $9, $10, $11,
      $12, $13, 'manual', $14,
      $15, $16, $17
    ) RETURNING id`,
    [
      d.nombre,
      d.rif_tax_id ?? null,
      d.rol,
      d.rubro,
      d.subrubro ?? null,
      d.ciudad ?? null,
      d.estado_region ?? null,
      d.direccion ?? null,
      d.sitio_web ?? null,
      d.telefono_principal ?? null,
      d.whatsapp_e164 ?? null,
      d.email_principal ?? null,
      d.email_compras ?? null,
      d.verificado,
      d.estado_pipeline,
      d.potencial_flota,
      d.notas ?? null,
    ]
  );

  const createdId = res.rows[0]?.id;
  if (!createdId) {
    return { ok: false, error: "No se obtuvo el ID de la empresa creada" };
  }

  revalidatePath("/empresas");
  revalidatePath("/");
  return { ok: true, data: { id: createdId } };
}

export async function updateEmpresaAction(
  raw: unknown
): Promise<ActionResult> {
  await requireSession();
  const parsed = EmpresaUpdateSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos inválidos al actualizar",
    };
  }

  const { id, ...fields } = parsed.data;
  const sets: string[] = [];
  const params: unknown[] = [];

  for (const col of UPDATABLE_COLUMNS) {
    if (col in fields && fields[col] !== undefined) {
      params.push(fields[col]);
      sets.push(`${col} = $${params.length}`);
    }
  }

  if (sets.length === 0) {
    return { ok: true };
  }

  params.push(id);
  await queryB2b(
    `UPDATE empresas SET ${sets.join(", ")} WHERE id = $${params.length}`,
    params
  );

  revalidatePath("/empresas");
  revalidatePath("/outreach");
  revalidatePath("/");
  return { ok: true };
}

export async function addContactoAction(
  raw: unknown
): Promise<ActionResult<{ id: string }>> {
  await requireSession();
  const parsed = ContactoCreateSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos de contacto inválidos",
    };
  }

  const id = await withB2bTransaction((client) =>
    insertContactoInTx(client, parsed.data)
  );

  revalidatePath("/empresas");
  return { ok: true, data: { id } };
}

export async function deleteContactoAction(
  raw: unknown
): Promise<ActionResult> {
  await requireSession();
  const parsed = ContactoDeleteSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Identificador de contacto inválido" };
  }

  await queryB2b(
    "DELETE FROM contactos WHERE id = $1 AND empresa_id = $2",
    [parsed.data.id, parsed.data.empresa_id]
  );

  revalidatePath("/empresas");
  return { ok: true };
}

export async function pauseEmpresaFollowupsAction(
  raw: unknown
): Promise<ActionResult> {
  await requireSession();
  const parsed = EmpresaIdSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Empresa inválida" };
  }

  await queryB2b(
    `UPDATE interacciones_outreach
     SET proximo_seguimiento_at = NULL
     WHERE empresa_id = $1 AND proximo_seguimiento_at IS NOT NULL`,
    [parsed.data.empresa_id]
  );

  revalidatePath("/empresas");
  revalidatePath("/outreach");
  revalidatePath("/");
  return { ok: true };
}

export async function reactivateEmpresaFollowupAction(
  raw: unknown
): Promise<ActionResult> {
  await requireSession();
  const parsed = EmpresaIdSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Empresa inválida" };
  }

  const res = await queryB2b(
    `UPDATE interacciones_outreach
     SET proximo_seguimiento_at = NOW()
     WHERE id = (
       SELECT i.id
       FROM interacciones_outreach i
       WHERE i.empresa_id = $1
         AND i.canal = 'email'
         AND i.direccion = 'saliente'
         AND i.estado <> 'fallido'
         AND i.paso_secuencia IN (1, 2)
         AND NOT EXISTS (
           SELECT 1 FROM interacciones_outreach r
           WHERE r.empresa_id = $1
             AND (r.direccion = 'entrante' OR r.estado = 'respondido')
         )
       ORDER BY i.created_at DESC
       LIMIT 1
     )
     RETURNING id`,
    [parsed.data.empresa_id]
  );

  if (res.rowCount === 0) {
    return {
      ok: false,
      error: "No hay un seguimiento elegible para reactivar en esta empresa",
    };
  }

  revalidatePath("/empresas");
  revalidatePath("/outreach");
  revalidatePath("/");
  return { ok: true };
}
