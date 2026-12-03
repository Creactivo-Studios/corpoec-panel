"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { updateLicitacionStatusAction } from "@/app/(dashboard)/licitaciones/actions";
import { NativeSelect } from "@/components/ui/select";
import { LICITACION_ESTADOS } from "@/lib/validation/schemas";

interface LicitacionStatusSelectProps {
  id: string;
  estado: string;
}

export function LicitacionStatusSelect({
  id,
  estado,
}: LicitacionStatusSelectProps) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  const handleChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    setBusy(true);
    await updateLicitacionStatusAction({ id, estado: e.target.value });
    setBusy(false);
    router.refresh();
  };

  return (
    <NativeSelect
      value={estado}
      disabled={busy}
      onChange={handleChange}
      aria-label="Cambiar estado de licitación"
      className="w-48"
    >
      {LICITACION_ESTADOS.map((item) => (
        <option key={item} value={item}>
          {item.replaceAll("_", " ")}
        </option>
      ))}
    </NativeSelect>
  );
}
