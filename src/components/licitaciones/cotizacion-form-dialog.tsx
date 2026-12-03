"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { upsertCotizacionAction } from "@/app/(dashboard)/licitaciones/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { EmpresaOption } from "@/lib/queries/licitaciones";
import { formatCurrencyUSD } from "@/lib/utils";
import { calculateClientOffer, COTIZACION_ESTADOS } from "@/lib/validation/schemas";

interface CotizacionFormDialogProps {
  licitacionId: string;
  proveedores: EmpresaOption[];
}

export function CotizacionFormDialog({
  licitacionId,
  proveedores,
}: CotizacionFormDialogProps) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [cost, setCost] = React.useState("");
  const [margin, setMargin] = React.useState("20");
  const [manualOffer, setManualOffer] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const previewOffer =
    cost.trim() && Number.isFinite(Number(cost))
      ? calculateClientOffer(Number(cost), Number(margin) || 0)
      : null;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const entrega = String(fd.get("tiempo_entrega_dias") ?? "").trim();

    const res = await upsertCotizacionAction({
      licitacion_id: licitacionId,
      empresa_proveedor_id: String(fd.get("empresa_proveedor_id") ?? ""),
      monto_costo_proveedor: cost.trim() ? Number(cost) : null,
      margen_porcentaje: margin.trim() ? Number(margin) : 20,
      monto_oferta_cliente: manualOffer.trim() ? Number(manualOffer) : null,
      tiempo_entrega_dias: entrega ? Number(entrega) : null,
      estado: String(fd.get("estado") ?? "recibida"),
      notas: String(fd.get("notas") ?? ""),
    });

    setSaving(false);
    if (!res.ok) {
      setError(res.error ?? "No se pudo guardar la cotización");
      return;
    }

    setOpen(false);
    setCost("");
    setMargin("20");
    setManualOffer("");
    router.refresh();
  };

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" />
        Registrar cotización
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogHeader>
          <DialogTitle>Cotización de proveedor</DialogTitle>
          <DialogDescription>
            Si dejas la oferta al cliente vacía, se calculará automáticamente con el margen.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-medium text-muted-foreground">Proveedor</label>
              <NativeSelect name="empresa_proveedor_id" required defaultValue="">
                <option value="" disabled>Selecciona un proveedor</option>
                {proveedores.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre}{p.ciudad ? ` (${p.ciudad})` : ""}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Costo proveedor (USD)</label>
              <Input type="number" step="0.01" min="0" value={cost} onChange={(e) => setCost(e.target.value)} placeholder="1000.00" className="font-mono" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Margen (%)</label>
              <Input type="number" step="0.1" min="0" max="500" value={margin} onChange={(e) => setMargin(e.target.value)} className="font-mono" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Oferta cliente manual (opcional)</label>
              <Input type="number" step="0.01" min="0" value={manualOffer} onChange={(e) => setManualOffer(e.target.value)} placeholder={previewOffer ? String(previewOffer) : "Automático"} className="font-mono" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Entrega (días)</label>
              <Input name="tiempo_entrega_dias" type="number" min="0" placeholder="10" className="font-mono" />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-medium text-muted-foreground">Estado</label>
              <NativeSelect name="estado" defaultValue="recibida">
                {COTIZACION_ESTADOS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </NativeSelect>
            </div>
          </div>

          {previewOffer !== null && !manualOffer && (
            <p className="rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 font-mono text-xs text-primary">
              Oferta estimada al cliente: {formatCurrencyUSD(previewOffer)}
            </p>
          )}

          <Textarea name="notas" placeholder="Condiciones de pago, garantía o validez" />

          {error && (
            <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Guardando..." : "Guardar cotización"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
