import Link from "next/link";
import { ArrowUpRight, Gauge } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface QuotaCardProps {
  quotaUsed: number;
  quotaLimit: number;
  quotaMonth: string;
}

export function QuotaCard({
  quotaUsed,
  quotaLimit,
  quotaMonth,
}: QuotaCardProps) {
  const safeLimit = Math.max(1, quotaLimit);
  const pct = Math.min(100, Math.round((quotaUsed / safeLimit) * 100));
  const remaining = Math.max(0, quotaLimit - quotaUsed);

  const tone =
    pct >= 95
      ? { badge: "destructive" as const, bar: "bg-destructive", label: "Límite alcanzado" }
      : pct >= 80
        ? { badge: "warning" as const, bar: "bg-warning", label: "Consumo elevado" }
        : { badge: "success" as const, bar: "bg-primary", label: "Disponible" };

  return (
    <Card className="lg:col-span-4">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2">
            <Gauge className="h-4 w-4 text-primary" />
            Cuota Google Places
          </CardTitle>
          <CardDescription>Periodo mensual {quotaMonth} (UTC)</CardDescription>
        </div>
        <Badge variant={tone.badge}>{tone.label}</Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-baseline justify-between">
          <span className="font-mono text-3xl font-bold tabular-nums text-foreground">
            {quotaUsed}
          </span>
          <span className="font-mono text-sm tabular-nums text-muted-foreground">
            de {quotaLimit} consultas
          </span>
        </div>

        <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className={`h-full rounded-full transition-all duration-300 ${tone.bar}`}
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="font-mono tabular-nums">
            Restantes: {remaining}
          </span>
          <Link
            href="/control"
            className="inline-flex items-center gap-1 font-medium text-primary hover:opacity-80"
          >
            Lanzar prospección
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
