"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { OutreachLogFilters, OutreachLogRow } from "@/lib/queries/outreach";
import { formatDateVE } from "@/lib/utils";
import {
  OUTREACH_CANALES,
  OUTREACH_DIRECCIONES,
  OUTREACH_ESTADOS,
} from "@/lib/validation/schemas";

interface OutreachLogTabProps {
  log: OutreachLogRow[];
  filters: OutreachLogFilters;
}

export function OutreachLogTab({ log, filters }: OutreachLogTabProps) {
  const router = useRouter();
  const [canal, setCanal] = React.useState(filters.canal ?? "");
  const [direccion, setDireccion] = React.useState(filters.direccion ?? "");
  const [estado, setEstado] = React.useState(filters.estado ?? "");

  const apply = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams({ tab: "bitacora" });
    if (canal) params.set("canal", canal);
    if (direccion) params.set("direccion", direccion);
    if (estado) params.set("estado", estado);
    router.push(`/outreach?${params.toString()}`);
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={apply}
        className="grid gap-3 rounded-xl border border-border/50 bg-card/80 p-4 sm:grid-cols-4"
      >
        <NativeSelect value={canal} onChange={(e) => setCanal(e.target.value)}>
          <option value="">Todos los canales</option>
          {OUTREACH_CANALES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </NativeSelect>
        <NativeSelect value={direccion} onChange={(e) => setDireccion(e.target.value)}>
          <option value="">Todas las direcciones</option>
          {OUTREACH_DIRECCIONES.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </NativeSelect>
        <NativeSelect value={estado} onChange={(e) => setEstado(e.target.value)}>
          <option value="">Todos los estados</option>
          {OUTREACH_ESTADOS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </NativeSelect>
        <Button type="submit">Aplicar filtros</Button>
      </form>

      <div className="rounded-xl border border-border/50 bg-card/80">
        {log.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">
            Sin interacciones que coincidan con estos filtros.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Empresa</TableHead>
                <TableHead>Canal y Paso</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Resumen</TableHead>
                <TableHead>Fecha</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {log.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <Link
                      href={`/empresas?selected=${row.empresa_id}`}
                      className="font-medium text-foreground hover:text-primary"
                    >
                      {row.empresa_nombre}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant={row.canal === "whatsapp" ? "success" : "info"}>
                        {row.canal}
                      </Badge>
                      <Badge variant="secondary">{row.direccion}</Badge>
                      <Badge variant="muted">Paso {row.paso_secuencia}</Badge>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        row.estado === "fallido" || row.estado === "rebotado"
                          ? "destructive"
                          : row.estado === "respondido"
                            ? "success"
                            : "default"
                      }
                    >
                      {row.estado}
                    </Badge>
                  </TableCell>
                  <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                    {row.asunto ?? row.resumen_contenido ?? "Sin detalle"}
                  </TableCell>
                  <TableCell className="whitespace-nowrap font-mono text-xs text-muted-foreground">
                    {formatDateVE(row.created_at)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
