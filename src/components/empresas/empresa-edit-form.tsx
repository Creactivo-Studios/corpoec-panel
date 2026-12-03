"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { updateEmpresaAction } from "@/app/(dashboard)/empresas/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { EmpresaRow } from "@/lib/queries/empresas";
import { PIPELINE_STATES, ROLES_EMPRESA } from "@/lib/validation/schemas";

const TEXT_FIELDS: Array<{ name: keyof EmpresaRow; label: string; type?: string; mono?: boolean; full?: boolean; required?: boolean }> = [
  { name: "email_compras", label: "Correo compras", type: "email" },
  { name: "email_principal", label: "Correo principal", type: "email" },
  { name: "whatsapp_e164", label: "WhatsApp E.164", mono: true },
  { name: "telefono_principal", label: "Teléfono principal", mono: true },
  { name: "rubro", label: "Rubro", required: true },
  { name: "subrubro", label: "Subrubro" },
  { name: "ciudad", label: "Ciudad" },
  { name: "estado_region", label: "Estado" },
  { name: "rif_tax_id", label: "RIF" },
  { name: "sitio_web", label: "Sitio web" },
  { name: "direccion", label: "Dirección", full: true },
];

export function EmpresaEditForm({ empresa }: { empresa: EmpresaRow }) {
  const router = useRouter();
  const [verificado, setVerificado] = React.useState(empresa.verificado);
  const [potencialFlota, setPotencialFlota] = React.useState(empresa.potencial_flota);
  const [saving, setSaving] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ ok: boolean; text: string } | null>(null);

  React.useEffect(() => {
    setVerificado(empresa.verificado);
    setPotencialFlota(empresa.potencial_flota);
    setFeedback(null);
  }, [empresa.id, empresa.verificado, empresa.potencial_flota]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    const fd = new FormData(e.currentTarget);
    const get = (key: string) => String(fd.get(key) ?? "");

    const res = await updateEmpresaAction({
      id: empresa.id,
      nombre: get("nombre"),
      rif_tax_id: get("rif_tax_id"),
      rol: get("rol"),
      rubro: get("rubro"),
      subrubro: get("subrubro"),
      ciudad: get("ciudad"),
      estado_region: get("estado_region"),
      direccion: get("direccion"),
      sitio_web: get("sitio_web"),
      telefono_principal: get("telefono_principal"),
      whatsapp_e164: get("whatsapp_e164"),
      email_principal: get("email_principal"),
      email_compras: get("email_compras"),
      estado_pipeline: get("estado_pipeline"),
      verificado,
      potencial_flota: potencialFlota,
      notas: get("notas"),
    });

    setSaving(false);
    setFeedback(
      res.ok
        ? { ok: true, text: "Cambios guardados en corpoec_b2b" }
        : { ok: false, text: res.error ?? "No se pudo guardar" }
    );
    if (res.ok) router.refresh();
  };

  return (
    <form key={empresa.id} onSubmit={handleSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1 sm:col-span-2">
          <label className="text-xs font-medium text-muted-foreground">Nombre</label>
          <Input name="nombre" defaultValue={empresa.nombre} required />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Estado pipeline</label>
          <NativeSelect name="estado_pipeline" defaultValue={empresa.estado_pipeline}>
            {PIPELINE_STATES.map((s) => (
              <option key={s} value={s}>{s.replaceAll("_", " ")}</option>
            ))}
          </NativeSelect>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Rol</label>
          <NativeSelect name="rol" defaultValue={empresa.rol}>
            {ROLES_EMPRESA.map((r) => (
              <option key={r} value={r}>{r.replaceAll("_", " ")}</option>
            ))}
          </NativeSelect>
        </div>
        {TEXT_FIELDS.map((f) => (
          <div key={f.name} className={`space-y-1 ${f.full ? "sm:col-span-2" : ""}`}>
            <label className="text-xs font-medium text-muted-foreground">{f.label}</label>
            <Input
              name={f.name}
              type={f.type ?? "text"}
              required={f.required}
              className={f.mono ? "font-mono" : undefined}
              defaultValue={String(empresa[f.name] ?? "")}
            />
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-6 pt-1">
        <label className="flex items-center gap-2 text-xs text-foreground">
          <Switch checked={verificado} onCheckedChange={setVerificado} />
          Verificado
        </label>
        <label className="flex items-center gap-2 text-xs text-foreground">
          <Switch checked={potencialFlota} onCheckedChange={setPotencialFlota} />
          Potencial flota
        </label>
      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground">Notas</label>
        <Textarea name="notas" defaultValue={empresa.notas ?? ""} />
      </div>

      {feedback && (
        <p className={feedback.ok ? "rounded-lg border border-success/40 bg-success/10 px-3 py-2 text-xs text-success" : "rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"}>
          {feedback.text}
        </p>
      )}

      <Button type="submit" disabled={saving} className="w-full sm:w-auto">
        <Save className="h-4 w-4" />
        {saving ? "Guardando..." : "Guardar cambios"}
      </Button>
    </form>
  );
}
