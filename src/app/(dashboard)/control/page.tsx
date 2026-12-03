import { Suspense } from "react";
import { DbMonitorCard } from "@/components/control/db-monitor-card";
import { Wf01TriggerCard } from "@/components/control/wf01-trigger-card";
import { ErrorBoundary } from "@/components/shell/error-boundary";
import { Skeleton } from "@/components/ui/skeleton";
import { getDatabaseHealth } from "@/lib/queries/control";

export const dynamic = "force-dynamic";

async function ControlContent() {
  const health = await getDatabaseHealth();

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <Wf01TriggerCard quota={health.quota} />
      <DbMonitorCard health={health} />
    </div>
  );
}

export default function ControlPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1.5">
        <h1 className="bg-gradient-to-b from-foreground to-foreground/75 bg-clip-text text-3xl font-bold tracking-tight text-transparent text-balance">
          Centro de Control y Bases de Datos
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground text-pretty leading-relaxed">
          Dispara búsquedas controladas de prospección con bloqueo automático de
          cuota mensual y supervisa el estado de PostgreSQL en tiempo real.
        </p>
      </header>

      <ErrorBoundary title="Error al cargar el centro de control">
        <Suspense
          fallback={
            <div className="grid gap-6 lg:grid-cols-12">
              <Skeleton className="h-96 rounded-xl lg:col-span-5" />
              <Skeleton className="h-96 rounded-xl lg:col-span-7" />
            </div>
          }
        >
          <ControlContent />
        </Suspense>
      </ErrorBoundary>
    </div>
  );
}
