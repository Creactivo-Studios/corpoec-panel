import { Suspense } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { LicitacionFormDialog } from "@/components/licitaciones/licitacion-form-dialog";
import { ErrorBoundary } from "@/components/shell/error-boundary";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  listEmpresasOptions,
  listLicitaciones,
} from "@/lib/queries/licitaciones";
import { formatCurrencyUSD, formatDateVE } from "@/lib/utils";

export const dynamic = "force-dynamic";

const PRIORITY_VARIANT: Record<string, BadgeProps["variant"]> = {
  alta: "destructive",
  media: "warning",
  baja: "muted",
};

async function LicitacionesContent() {
  const [items, clientes] = await Promise.all([
    listLicitaciones(),
    listEmpresasOptions("clientes"),
  ]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="font-mono text-xs text-muted-foreground">
          {items.length} licitaciones registradas
        </p>
        <LicitacionFormDialog clientes={clientes} />
      </div>

      <div className="rounded-xl border border-border/50 bg-card/80">
        {items.length === 0 ? (
          <p className="p-10 text-center text-sm text-muted-foreground">
            Aún no hay licitaciones registradas para Etapa 2. Crea la primera para
            comparar proveedores subcontratistas.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Licitación</TableHead>
                <TableHead>Prioridad</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Cotizaciones</TableHead>
                <TableHead>Fecha límite</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <Link
                      href={`/licitaciones/${item.id}`}
                      className="inline-flex items-center gap-1.5 font-medium text-foreground hover:text-primary"
                    >
                      {item.titulo}
                      <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {item.rubro_requerido}
                      {item.cliente_nombre ? ` (${item.cliente_nombre})` : ""}
                    </p>
                  </TableCell>
                  <TableCell>
                    <Badge variant={PRIORITY_VARIANT[item.prioridad] ?? "secondary"}>
                      {item.prioridad}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="default">
                      {item.estado.replaceAll("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs tabular-nums">
                    <span className="text-foreground">{item.cotizaciones_count}</span>
                    {item.mejor_oferta && (
                      <span className="ml-2 text-success">
                        {formatCurrencyUSD(item.mejor_oferta)}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {formatDateVE(item.fecha_limite)}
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

export default function LicitacionesPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1.5">
        <h1 className="bg-gradient-to-b from-foreground to-foreground/75 bg-clip-text text-3xl font-bold tracking-tight text-transparent text-balance">
          Licitaciones y Subcontratación (Etapa 2)
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground text-pretty leading-relaxed">
          Gestiona requerimientos de clientes, compara márgenes de proveedores y
          selecciona ofertas ganadoras de forma atómica.
        </p>
      </header>

      <ErrorBoundary title="Error al cargar licitaciones">
        <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
          <LicitacionesContent />
        </Suspense>
      </ErrorBoundary>
    </div>
  );
}
