import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { CotizacionFormDialog } from "@/components/licitaciones/cotizacion-form-dialog";
import { CotizacionesTable } from "@/components/licitaciones/cotizaciones-table";
import { LicitacionStatusSelect } from "@/components/licitaciones/licitacion-status-select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  getLicitacionDetail,
  listEmpresasOptions,
} from "@/lib/queries/licitaciones";
import { formatDateVE } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function LicitacionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [detail, proveedores] = await Promise.all([
    getLicitacionDetail(id),
    listEmpresasOptions("proveedores"),
  ]);

  if (!detail) notFound();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <Link
            href="/licitaciones"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver a licitaciones
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-foreground text-balance">
            {detail.titulo}
          </h1>
          <div className="flex flex-wrap gap-2">
            <Badge variant="default">{detail.rubro_requerido}</Badge>
            <Badge variant="secondary">
              {detail.ejecucion_tipo.replaceAll("_", " ")}
            </Badge>
            <Badge variant="warning">Prioridad {detail.prioridad}</Badge>
            {detail.codigo_externo && (
              <Badge variant="muted" className="font-mono">
                {detail.codigo_externo}
              </Badge>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <LicitacionStatusSelect id={detail.id} estado={detail.estado} />
          <CotizacionFormDialog
            licitacionId={detail.id}
            proveedores={proveedores}
          />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Alcance y condiciones</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3 text-sm">
          <div>
            <p className="text-xs text-muted-foreground">Cliente</p>
            <p className="mt-1 font-medium text-foreground">
              {detail.cliente_nombre ?? "Sin cliente asignado"}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Fecha límite</p>
            <p className="mt-1 font-mono text-foreground">
              {formatDateVE(detail.fecha_limite)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Adjuntos</p>
            {detail.carpeta_adjuntos_url ? (
              <a
                href={detail.carpeta_adjuntos_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-primary hover:opacity-80"
              >
                Abrir carpeta
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : (
              <p className="mt-1 text-muted-foreground">Sin enlace</p>
            )}
          </div>
          {detail.descripcion_alcance && (
            <div className="sm:col-span-3">
              <p className="text-xs text-muted-foreground">Descripción</p>
              <p className="mt-1 text-foreground text-pretty leading-relaxed">
                {detail.descripcion_alcance}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <section className="space-y-3">
        <h2 className="text-lg font-bold tracking-tight text-foreground">
          Comparador de cotizaciones ({detail.cotizaciones.length})
        </h2>
        <CotizacionesTable
          licitacionId={detail.id}
          cotizaciones={detail.cotizaciones}
        />
      </section>
    </div>
  );
}
