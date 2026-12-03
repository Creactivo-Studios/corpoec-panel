import { Suspense } from "react";
import { OutreachTabs } from "@/components/outreach/outreach-tabs";
import { ErrorBoundary } from "@/components/shell/error-boundary";
import { Skeleton } from "@/components/ui/skeleton";
import { getOutreachView } from "@/lib/queries/outreach";

export const dynamic = "force-dynamic";

interface OutreachSearchParams {
  tab?: string;
  canal?: string;
  direccion?: string;
  estado?: string;
}

async function OutreachContent({ sp }: { sp: OutreachSearchParams }) {
  const filters = {
    canal: sp.canal,
    direccion: sp.direccion,
    estado: sp.estado,
  };
  const data = await getOutreachView(filters);
  const initialTab =
    sp.tab === "seguimientos" || sp.tab === "bitacora" ? sp.tab : "cola";

  return <OutreachTabs data={data} initialTab={initialTab} filters={filters} />;
}

export default async function OutreachPage({
  searchParams,
}: {
  searchParams: Promise<OutreachSearchParams>;
}) {
  const sp = await searchParams;

  return (
    <div className="space-y-6">
      <header className="space-y-1.5">
        <h1 className="bg-gradient-to-b from-foreground to-foreground/75 bg-clip-text text-3xl font-bold tracking-tight text-transparent text-balance">
          Outreach y Seguimientos WF-02
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground text-pretty leading-relaxed">
          Supervisa el próximo lote automático (Lunes a Viernes, 08:30 hora
          Venezuela), pausa o reactiva seguimientos D+3 y D+7 y audita la bitácora
          completa de correo y WhatsApp.
        </p>
      </header>

      <ErrorBoundary title="Error al cargar el módulo de outreach">
        <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
          <OutreachContent sp={sp} />
        </Suspense>
      </ErrorBoundary>
    </div>
  );
}
