"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Award } from "lucide-react";
import { selectWinningCotizacionAction } from "@/app/(dashboard)/licitaciones/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { CotizacionRow } from "@/lib/queries/licitaciones";
import { formatCurrencyUSD } from "@/lib/utils";

interface CotizacionesTableProps {
  licitacionId: string;
  cotizaciones: CotizacionRow[];
}

export function CotizacionesTable({
  licitacionId,
  cotizaciones,
}: CotizacionesTableProps) {
  const router = useRouter();
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const handleSelectWinner = async (cotizacionId: string) => {
    setBusyId(cotizacionId);
    setError(null);
    const res = await selectWinningCotizacionAction({
      licitacion_id: licitacionId,
      cotizacion_id: cotizacionId,
    });
    setBusyId(null);
    if (!res.ok) {
      setError(res.error ?? "No se pudo seleccionar el ganador");
      return;
    }
    router.refresh();
  };

  if (cotizaciones.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border/70 p-8 text-center text-sm text-muted-foreground">
        Aún no hay cotizaciones registradas para esta licitación.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {error && (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </p>
      )}
      <div className="rounded-xl border border-border/50 bg-card/80">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Proveedor</TableHead>
              <TableHead>Costo</TableHead>
              <TableHead>Margen</TableHead>
              <TableHead>Oferta cliente</TableHead>
              <TableHead>Entrega</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Selección</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {cotizaciones.map((cot) => (
              <TableRow key={cot.id}>
                <TableCell>
                  <p className="font-medium text-foreground">{cot.proveedor_nombre}</p>
                  {cot.notas && (
                    <p className="max-w-xs truncate text-xs text-muted-foreground">{cot.notas}</p>
                  )}
                </TableCell>
                <TableCell className="font-mono text-xs tabular-nums">
                  {formatCurrencyUSD(cot.monto_costo_proveedor)}
                </TableCell>
                <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">
                  {cot.margen_porcentaje ?? "20"}%
                </TableCell>
                <TableCell className="font-mono text-sm font-semibold tabular-nums text-foreground">
                  {formatCurrencyUSD(cot.monto_oferta_cliente)}
                </TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">
                  {cot.tiempo_entrega_dias !== null ? `${cot.tiempo_entrega_dias} d` : "N/D"}
                </TableCell>
                <TableCell>
                  <Badge
                    variant={
                      cot.estado === "seleccionada"
                        ? "success"
                        : cot.estado === "descartada"
                          ? "destructive"
                          : "info"
                    }
                  >
                    {cot.estado}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  {cot.estado === "seleccionada" ? (
                    <Badge variant="success">Ganadora</Badge>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={busyId === cot.id}
                      onClick={() => handleSelectWinner(cot.id)}
                    >
                      <Award className="h-3.5 w-3.5" />
                      Seleccionar ganador
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
