"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Play, Radar } from "lucide-react";
import { triggerWf01SearchAction } from "@/app/(dashboard)/control/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import type { QuotaStatus, TriggerWf01Result } from "@/lib/queries/control";

interface Wf01TriggerCardProps {
  quota: QuotaStatus;
}

export function Wf01TriggerCard({ quota }: Wf01TriggerCardProps) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [result, setResult] = React.useState<TriggerWf01Result | null>(null);

  const remaining = Math.max(0, quota.monthlyLimit - quota.requestsUsed);
  const exhausted = remaining === 0;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setResult(null);
    const fd = new FormData(e.currentTarget);

    const res = await triggerWf01SearchAction({
      rol: String(fd.get("rol") ?? "cliente_objetivo"),
      rubro: String(fd.get("rubro") ?? ""),
      ciudad: String(fd.get("ciudad") ?? ""),
      limite: Number(fd.get("limite") ?? 10),
    });

    setBusy(false);
    setResult(res);
    if (res.ok) router.refresh();
  };

  return (
    <Card className="lg:col-span-5">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2">
            <Radar className="h-4 w-4 text-primary" />
            Disparar Prospección WF-01
          </CardTitle>
          <CardDescription>
            Ejecuta el mismo motor Google Places que el bot de Telegram (/buscar
            sigue activo en paralelo)
          </CardDescription>
        </div>
        <Badge variant={exhausted ? "destructive" : "default"} className="font-mono">
          {remaining} libres
        </Badge>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="rounded-lg border border-border/60 bg-background/50 p-3 text-xs text-muted-foreground text-pretty leading-relaxed">
          Consumo actual ({quota.monthKey} UTC):{" "}
          <span className="font-mono font-semibold text-foreground">
            {quota.requestsUsed} de {quota.monthlyLimit}
          </span>
          . Cada ejecución consume 1 consulta API independientemente del límite
          de empresas (máximo 20).
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Rol destino</label>
            <NativeSelect name="rol" defaultValue="cliente_objetivo" disabled={busy || exhausted}>
              <option value="cliente_objetivo">Cliente objetivo (Etapa 1 flotas)</option>
              <option value="proveedor_subcontrato">Proveedor subcontrato (Etapa 2)</option>
            </NativeSelect>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Rubro a buscar</label>
            <Input
              name="rubro"
              required
              disabled={busy || exhausted}
              placeholder="Ej. Transporte de carga, distribuidora alimentos"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Ciudad</label>
              <Input name="ciudad" required disabled={busy || exhausted} placeholder="Ej. Caracas, Valencia" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Límite (1 a 20)</label>
              <Input name="limite" type="number" min={1} max={20} defaultValue={10} disabled={busy || exhausted} className="font-mono" />
            </div>
          </div>

          <Button type="submit" disabled={busy || exhausted} className="w-full">
            <Play className="h-4 w-4" />
            {exhausted ? "Cuota mensual agotada" : busy ? "Ejecutando en n8n..." : "Lanzar búsqueda WF-01"}
          </Button>
        </form>

        {result && (
          <div
            className={
              result.ok
                ? "space-y-2 rounded-lg border border-success/40 bg-success/10 p-3 text-xs text-success"
                : "rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"
            }
          >
            <p>{result.message}</p>
            {result.ok && (
              <Link href="/empresas" className="inline-flex items-center gap-1 font-semibold underline">
                Ver empresas importadas
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
