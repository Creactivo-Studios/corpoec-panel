"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
import { getB2bPool } from "@/lib/db/b2b";
import {
  pauseFollowupInDb,
  reactivateFollowupInDb,
} from "@/lib/queries/outreach";
import { EmpresaIdSchema } from "@/lib/validation/schemas";

export interface OutreachActionResult {
  ok: boolean;
  error?: string;
}

export async function pauseFollowupAction(
  empresaId: string
): Promise<OutreachActionResult> {
  await requireSession();
  const parsed = EmpresaIdSchema.safeParse({ empresa_id: empresaId });
  if (!parsed.success) {
    return { ok: false, error: "Identificador de empresa inválido" };
  }

  await pauseFollowupInDb(getB2bPool(), parsed.data.empresa_id);
  revalidatePath("/outreach");
  revalidatePath("/empresas");
  revalidatePath("/");
  return { ok: true };
}

export async function reactivateFollowupAction(
  empresaId: string
): Promise<OutreachActionResult> {
  await requireSession();
  const parsed = EmpresaIdSchema.safeParse({ empresa_id: empresaId });
  if (!parsed.success) {
    return { ok: false, error: "Identificador de empresa inválido" };
  }

  const reactivated = await reactivateFollowupInDb(
    getB2bPool(),
    parsed.data.empresa_id
  );
  if (!reactivated) {
    return {
      ok: false,
      error: "No hay un correo elegible para reactivar seguimiento",
    };
  }

  revalidatePath("/outreach");
  revalidatePath("/empresas");
  revalidatePath("/");
  return { ok: true };
}
