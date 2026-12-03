import { Suspense } from "react";
import Link from "next/link";
import { Building2, FileSpreadsheet, Factory, Target } from "lucide-react";
import { ChatwootMonitorCard } from "@/components/dashboard/chatwoot-monitor-card";
import {
  ChatwootCardSkeleton,
  DashboardSkeleton,
} from "@/components/dashboard/dashboard-skeleton";
import { OutreachKpiCard } from "@/components/dashboard/outreach-kpi-card";
import { PipelineFunnelCard } from "@/components/dashboard/pipeline-funnel-card";
import { QuotaCard } from "@/components/dashboard/quota-card";
import { RecentRepliesCard } from "@/components/dashboard/recent-replies-card";
import { ErrorBoundary } from "@/components/shell/error-boundary";
import { Card, CardContent } from "@/components/ui/card";
import { getChatwootSummary, getDashboardSummary } from "@/lib/queries/dashboard";

export const dynamic = "force-dynamic";

async function ChatwootSection() {
  const chatwoot = await getChatwootSummary();
  return <ChatwootMonitorCard summary={chatwoot} />;
}

async function ExecutiveContent() {
  const summary = await getDashboardSummary();

  const kpis = [
    {
      label: "Empresas registradas",
      value: summary.totalEmpresas,
      href: "/empresas",
      icon: Building2,
    },
    {
      label: "Clientes objetivo",
      value: summary.clientesObjetivo,
      href: "/empresas?rol=cliente_objetivo",
      icon: Target,
    },
    {
      label: "Proveedores subcontrato",
      value: summary.proveedoresSubcontrato,
      href: "/empresas?rol=proveedor_subcontrato",
      icon: Factory,
    },
    {
      label: "Licitaciones abiertas",
      value: summary.licitacionesAbiertas,
      href: "/licitaciones",
      icon: FileSpreadsheet,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link key={kpi.label} href={kpi.href} className="group block">
              <Card className="transition-colors hover:border-primary/40">
                <CardContent className="flex items-start justify-between p-5">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">
                      {kpi.label}
                    </p>
                    <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-foreground">
                      {kpi.value}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border/60 bg-background/60 p-2.5 text-primary transition-colors group-hover:bg-primary/15">
                    <Icon className="h-4 w-4" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <PipelineFunnelCard
          pipeline={summary.pipeline}
          totalEmpresas={summary.totalEmpresas}
        />
        <OutreachKpiCard summary={summary} />
        <QuotaCard
          quotaUsed={summary.quotaUsed}
          quotaLimit={summary.quotaLimit}
          quotaMonth={summary.quotaMonth}
        />
        <ErrorBoundary title="Monitor Chatwoot no disponible">
          <Suspense fallback={<ChatwootCardSkeleton />}>
            <ChatwootSection />
          </Suspense>
        </ErrorBoundary>
        <RecentRepliesCard replies={summary.recentReplies} />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1.5">
        <h1 className="bg-gradient-to-b from-foreground to-foreground/75 bg-clip-text text-3xl font-bold tracking-tight text-transparent text-balance">
          Resumen Ejecutivo B2B
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground text-pretty leading-relaxed">
          Estado consolidado de prospección industrial, seguimiento multicanal y
          atención comercial de CorpoEC.
        </p>
      </header>

      <ErrorBoundary title="Error en métricas ejecutivas">
        <Suspense fallback={<DashboardSkeleton />}>
          <ExecutiveContent />
        </Suspense>
      </ErrorBoundary>
    </div>
  );
}
