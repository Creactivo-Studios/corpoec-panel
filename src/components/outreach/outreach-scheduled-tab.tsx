"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PauseCircle, PlayCircle } from "lucide-react";
import {
  pauseFollowupAction,
  reactivateFollowupAction,
} from "@/app/(dashboard)/outreach/actions";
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
import type {
  PausedCompanyRow,
  ScheduledFollowupRow,
} from "@/lib/queries/outreach";
import { formatDateVE } from "@/lib/utils";

interface OutreachScheduledTabProps {
  scheduled: ScheduledFollowupRow[];
  paused: PausedCompanyRow[];
}

export function OutreachScheduledTab({
  scheduled,
  paused,
}: OutreachScheduledTabProps) {
  const router = useRouter();
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const run = async (fn: (id: string) => Promise<unknown>, empresaId: string) => {
    setBusyId(empresaId);
    await fn(empresaId);
    setBusyId(null);
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border/50 bg-card/80">
        {scheduled.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">
            No hay seguimientos D+3 o D+7 programados actualmente.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Empresa</TableHead>
                <TableHead>Canal y Paso</TableHead>
                <TableHead>Próximo envío</TableHead>
                <TableHead className="text-right">Acción</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {scheduled.map((row) => (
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
                    <div className="flex gap-1.5">
                      <Badge variant={row.canal === "whatsapp" ? "success" : "info"}>
                        {row.canal}
                      </Badge>
                      <Badge variant="secondary">Paso {row.paso_secuencia}</Badge>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-warning">
                    {formatDateVE(row.proximo_seguimiento_at)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busyId === row.empresa_id}
                      onClick={() => run(pauseFollowupAction, row.empresa_id)}
                    >
                      <PauseCircle className="h-3.5 w-3.5" />
                      Pausar
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {paused.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-foreground">
            Seguimientos pausados reactivables
          </h2>
          <div className="rounded-xl border border-border/50 bg-card/80">
            <Table>
              <TableBody>
                {paused.map((item) => (
                  <TableRow key={item.empresa_id}>
                    <TableCell className="font-medium text-foreground">
                      {item.empresa_nombre}
                    </TableCell>
                    <TableCell>
                      <Badge variant="muted">Último paso {item.ultimo_paso}</Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {formatDateVE(item.ultimo_envio_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={busyId === item.empresa_id}
                        onClick={() => run(reactivateFollowupAction, item.empresa_id)}
                      >
                        <PlayCircle className="h-3.5 w-3.5" />
                        Reactivar
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  );
}
