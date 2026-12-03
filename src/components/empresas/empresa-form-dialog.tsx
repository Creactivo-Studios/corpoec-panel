"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { createEmpresaAction } from "@/app/(dashboard)/empresas/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { PIPELINE_STATES, ROLES_EMPRESA } from "@/lib/validation/schemas";

interface EmpresaFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EmpresaFormDialog({ open, onOpenChange }: EmpresaFormDialogProps) {
  const router = useRouter();
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [verificado, setVerificado] = React.useState(true);
  const [potencialFlota, setPotencialFlota] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const get = (k: string) => String(fd.get(k) ?? "");

    const res = await createEmpresaAction({
      nombre: get("nombre"),
      rif_tax_id: get("rif_tax_id"),
      rol: get("rol") || "cliente_objetivo",
      rubro: get("rubro"),
      ciudad: get("ciudad"),
      email_compras: get("email_compras"),
      email_principal: get("email_principal"),
      whatsapp_e164: get("whatsapp_e164"),
      estado_pipeline: get("estado_pipeline") || "enriquecido",
      verificado,
      potencial_flota: potencialFlota,
      notas: get("notas"),
    });

    setSaving(false);
    if (!res.ok) {
      setError(res.error ?? "No se pudo crear la empresa");
      return;
    }
    onOpenChange(false);
    router.refresh();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogHeader>
        <DialogTitle>Registrar empresa manual</DialogTitle>
        <DialogDescription>
          Se guardará con fuente manual y quedará disponible inmediatamente en el CRM.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Input name="nombre" required placeholder="Razón social o nombre comercial" className="sm:col-span-2" />
          <Input name="rif_tax_id" placeholder="RIF (ej. J-12345678-9)" />
          <NativeSelect name="rol" defaultValue="cliente_objetivo">
            {ROLES_EMPRESA.map((r) => (
              <option key={r} value={r}>{r.replaceAll("_", " ")}</option>
            ))}
          </NativeSelect>
          <Input name="rubro" required placeholder="Rubro (ej. Transporte, construcción)" />
          <Input name="ciudad" placeholder="Ciudad (ej. Caracas, Valencia)" />
          <Input name="email_compras" type="email" placeholder="Correo compras" />
          <Input name="email_principal" type="email" placeholder="Correo principal" />
          <Input name="whatsapp_e164" placeholder="WhatsApp +584141234567" className="font-mono" />
          <NativeSelect name="estado_pipeline" defaultValue="enriquecido">
            {PIPELINE_STATES.map((s) => (
              <option key={s} value={s}>{s.replaceAll("_", " ")}</option>
            ))}
          </NativeSelect>
        </div>

        <div className="flex flex-wrap gap-6 pt-1">
          <label className="flex items-center gap-2 text-xs text-foreground">
            <Switch checked={verificado} onCheckedChange={setVerificado} />
            Verificado para prospección
          </label>
          <label className="flex items-center gap-2 text-xs text-foreground">
            <Switch checked={potencialFlota} onCheckedChange={setPotencialFlota} />
            Potencial flota
          </label>
        </div>

        <Textarea name="notas" placeholder="Observaciones comerciales o técnicas" />

        {error && (
          <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Guardando..." : "Crear empresa"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
