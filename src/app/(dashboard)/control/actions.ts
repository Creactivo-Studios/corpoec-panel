"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
import {
  executeWf01Trigger,
  type TriggerWf01Result,
} from "@/lib/queries/control";

export async function triggerWf01SearchAction(
  raw: unknown
): Promise<TriggerWf01Result> {
  await requireSession();
  const result = await executeWf01Trigger(raw);

  if (result.ok) {
    revalidatePath("/control");
    revalidatePath("/empresas");
    revalidatePath("/");
  }

  return result;
}
