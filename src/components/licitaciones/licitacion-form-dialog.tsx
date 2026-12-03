"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { createLicitacionAction } from "@/app/(dashboard)/licitaciones/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { EmpresaOption } from "@/lib/queries/licitaciones";
import {
  LICITACION_EJECUCION,
  LICITACION_PRIORIDADES,
} from "@/lib/validation/schemas";

interface LicitacionFormDialogProps {
  clientes: EmpresaOption[];
}

export function LicitacionFormDialog({ clientes }: LicitacionFormDialogProps) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const get = (k: string) => String(fd.get(k) ?? "");

    const res = await createLicitacionAction({
      empresa_cliente_id: get("empresa_cliente_id"),
      codigo_externo: get("codigo_externo"),
      titulo: get("titulo"),
      rubro_requerido: get("rubro_requerido"),
      descripcion_alcance: get("descripcion_alcance"),
      ejecucion_tipo: get("ejecucion_tipo") || "subcontratada",
      prioridad: get("prioridad") || "media",
      fecha_limite: get("fecha_limite"),
      carpeta_adjuntos_url: get("carpeta_adjuntos_url"),
    });

    setSaving(false);
    if (!res.ok) {
      setError(res.error ?? "No se pudo crear la licitación");
      return;
    }

    setOpen(false);
    router.refresh();
  };

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" />
        Nueva licitación
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogHeader>
          <DialogTitle>Registrar licitación o RFQ</DialogTitle>
          <DialogDescription>
            Crea una oportunidad de Etapa 2 para cotizar con proveedores subcontratistas.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input name="titulo" required placeholder="Título del requerimiento" className="sm:col-span-2" />
            <Input name="rubro_requerido" required placeholder="Rubro requerido (ej. Climatización)" />
            <Input name="codigo_externo" placeholder="Código RFQ o referencia" />
            <NativeSelect name="empresa_cliente_id" defaultValue="">
              <option value="">Cliente (opcional)</option>
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>{c.nombre}</option>
              ))}
            </NativeSelect>
            <NativeSelect name="ejecucion_tipo" defaultValue="subcontratada">
              {LICITACION_EJECUCION.map((t) => (
                <option key={t} value={t}>{t.replaceAll("_", " ")}</option>
              ))}
            </NativeSelect>
            <NativeSelect name="prioridad" defaultValue="media">
              {LICITACION_PRIORIDADES.map((p) => (
                <option key={p} value={p}>Prioridad {p}</option>
              ))}
            </NativeSelect>
            <Input name="fecha_limite" type="date" />
            <Input name="carpeta_adjuntos_url" placeholder="URL carpeta de pliegos (https://...)" className="sm:col-span-2" />
          </div>

          <Textarea name="descripcion_alcance" placeholder="Alcance técnico, cantidades o condiciones de entrega" />

          {error && (
            <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Guardando..." : "Crear licitación"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
