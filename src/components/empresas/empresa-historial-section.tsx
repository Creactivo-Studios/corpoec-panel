"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { PauseCircle, PlayCircle } from "lucide-react";
import {
  pauseEmpresaFollowupsAction,
  reactivateEmpresaFollowupAction,
} from "@/app/(dashboard)/empresas/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { InteraccionRow } from "@/lib/queries/empresas";
import { formatDateVE } from "@/lib/utils";

interface EmpresaHistorialSectionProps {
  empresaId: string;
  interacciones: InteraccionRow[];
  hasActiveFollowup: boolean;
  canReactivateFollowup: boolean;
}

export function EmpresaHistorialSection({
  empresaId,
  interacciones,
  hasActiveFollowup,
  canReactivateFollowup,
}: EmpresaHistorialSectionProps) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  const runAction = async (fn: (input: { empresa_id: string }) => Promise<unknown>) => {
    setBusy(true);
    await fn({ empresa_id: empresaId });
    setBusy(false);
    router.refresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 bg-background/60 p-3">
        <span className="text-xs text-muted-foreground">
          Control de secuencia D+3 y D+7 sin eliminar historial
        </span>
        <div className="flex gap-2">
          {hasActiveFollowup && (
            <Button
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => runAction(pauseEmpresaFollowupsAction)}
            >
              <PauseCircle className="h-3.5 w-3.5" />
              Pausar seguimientos
            </Button>
          )}
          {canReactivateFollowup && (
            <Button
              variant="secondary"
              size="sm"
              disabled={busy}
              onClick={() => runAction(reactivateEmpresaFollowupAction)}
            >
              <PlayCircle className="h-3.5 w-3.5" />
              Reactivar seguimiento
            </Button>
          )}
        </div>
      </div>

      {interacciones.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border/70 p-4 text-center text-xs text-muted-foreground">
          Sin interacciones registradas para esta empresa.
        </p>
      ) : (
        <ul className="space-y-2.5">
          {interacciones.map((item) => (
            <li
              key={item.id}
              className="rounded-lg border border-border/50 bg-background/50 p-3 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Badge variant={item.canal === "whatsapp" ? "success" : "info"}>
                    {item.canal}
                  </Badge>
                  <Badge variant="secondary">Paso {item.paso_secuencia}</Badge>
                  <Badge
                    variant={
                      item.estado === "fallido" || item.estado === "rebotado"
                        ? "destructive"
                        : item.estado === "respondido"
                          ? "success"
                          : "muted"
                    }
                  >
                    {item.estado}
                  </Badge>
                </div>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {formatDateVE(item.created_at)}
                </span>
              </div>
              {(item.asunto || item.resumen_contenido) && (
                <p className="mt-2 text-foreground text-pretty leading-relaxed">
                  {item.asunto ?? item.resumen_contenido}
                </p>
              )}
              {item.proximo_seguimiento_at && (
                <p className="mt-1.5 font-mono text-[11px] text-warning">
                  Próximo seguimiento: {formatDateVE(item.proximo_seguimiento_at)}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
