import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { PipelineCount } from "@/lib/queries/dashboard";

const PIPELINE_META: Array<{
  key: string;
  label: string;
  barClass: string;
}> = [
  { key: "nuevo", label: "Nuevo", barClass: "bg-muted-foreground" },
  { key: "enriquecido", label: "Enriquecido", barClass: "bg-info" },
  { key: "contactado", label: "Contactado", barClass: "bg-primary" },
  { key: "interesado", label: "Interesado", barClass: "bg-warning" },
  {
    key: "registro_proveedor",
    label: "Registro proveedor",
    barClass: "bg-primary",
  },
  { key: "homologado", label: "Homologado", barClass: "bg-success" },
  { key: "descartado", label: "Descartado", barClass: "bg-destructive" },
];

interface PipelineFunnelCardProps {
  pipeline: PipelineCount[];
  totalEmpresas: number;
}

export function PipelineFunnelCard({
  pipeline,
  totalEmpresas,
}: PipelineFunnelCardProps) {
  const map = new Map(pipeline.map((item) => [item.estado_pipeline, item.total]));
  const denominator = Math.max(1, totalEmpresas);

  return (
    <Card className="lg:col-span-7">
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="space-y-1">
          <CardTitle>Embudo Comercial B2B</CardTitle>
          <CardDescription>
            Distribución actual de cuentas por estado del pipeline
          </CardDescription>
        </div>
        <Link
          href="/empresas"
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-primary transition-opacity hover:opacity-80"
        >
          Ver directorio
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </CardHeader>
      <CardContent className="space-y-3.5">
        {PIPELINE_META.map((stage) => {
          const count = map.get(stage.key) ?? 0;
          const pct = Math.round((count / denominator) * 100);
          return (
            <Link
              key={stage.key}
              href={`/empresas?estado=${stage.key}`}
              className="group block rounded-lg p-1.5 transition-colors hover:bg-muted/50"
            >
              <div className="mb-1.5 flex items-center justify-between text-sm">
                <span className="font-medium text-foreground group-hover:text-primary">
                  {stage.label}
                </span>
                <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
                  <span className="text-muted-foreground">{pct}%</span>
                  <span className="min-w-[2.5rem] text-right font-semibold text-foreground">
                    {count}
                  </span>
                </div>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${stage.barClass}`}
                  style={{ width: `${Math.max(count > 0 ? 3 : 0, pct)}%` }}
                />
              </div>
            </Link>
          );
        })}
      </CardContent>
    </Card>
  );
}
