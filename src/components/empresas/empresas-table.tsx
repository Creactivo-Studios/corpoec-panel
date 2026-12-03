import Link from "next/link";
import { CheckCircle2, ChevronLeft, ChevronRight, Mail, MessageCircle } from "lucide-react";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { PaginatedEmpresas } from "@/lib/queries/empresas";

interface EmpresasTableProps {
  data: PaginatedEmpresas;
  currentParams: Record<string, string | undefined>;
}

const STATE_VARIANT: Record<string, BadgeProps["variant"]> = {
  nuevo: "muted",
  enriquecido: "info",
  contactado: "default",
  interesado: "warning",
  registro_proveedor: "default",
  homologado: "success",
  descartado: "destructive",
};

function buildUrl(
  base: Record<string, string | undefined>,
  overrides: Record<string, string | undefined>
): string {
  const params = new URLSearchParams();
  for (const [key, val] of Object.entries({ ...base, ...overrides })) {
    if (val) params.set(key, val);
  }
  const qs = params.toString();
  return `/empresas${qs ? `?${qs}` : ""}`;
}

export function EmpresasTable({ data, currentParams }: EmpresasTableProps) {
  return (
    <div className="space-y-4 rounded-xl border border-border/50 bg-card/80 backdrop-blur-md">
      {data.items.length === 0 ? (
        <p className="p-10 text-center text-sm text-muted-foreground">
          No hay empresas que coincidan con los filtros seleccionados.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Empresa</TableHead>
              <TableHead>Rubro y Ciudad</TableHead>
              <TableHead>Canales directos</TableHead>
              <TableHead>Pipeline</TableHead>
              <TableHead>Rol</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((emp) => {
              const email = emp.email_compras || emp.email_principal;
              return (
                <TableRow key={emp.id}>
                  <TableCell>
                    <Link
                      href={buildUrl(currentParams, { selected: emp.id })}
                      className="block space-y-1 font-medium text-foreground transition-colors hover:text-primary"
                    >
                      <span className="flex items-center gap-1.5">
                        {emp.nombre}
                        {emp.verificado && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-success" />}
                      </span>
                      {emp.rif_tax_id && (
                        <span className="block font-mono text-xs text-muted-foreground">{emp.rif_tax_id}</span>
                      )}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <p className="text-sm text-foreground">{emp.rubro}</p>
                    <p className="text-xs text-muted-foreground">{emp.ciudad ?? "Sin ciudad"}</p>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1 text-xs">
                      {email && (
                        <span className="inline-flex items-center gap-1.5 font-mono text-foreground">
                          <Mail className="h-3 w-3 text-info" />
                          <span className="max-w-[220px] truncate">{email}</span>
                        </span>
                      )}
                      {emp.whatsapp_e164 && (
                        <span className="inline-flex items-center gap-1.5 font-mono text-muted-foreground">
                          <MessageCircle className="h-3 w-3 text-success" />
                          {emp.whatsapp_e164}
                        </span>
                      )}
                      {!email && !emp.whatsapp_e164 && <Badge variant="muted" className="w-fit">Sin canal</Badge>}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={STATE_VARIANT[emp.estado_pipeline] ?? "secondary"}>
                      {emp.estado_pipeline.replaceAll("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{emp.rol.replaceAll("_", " ")}</Badge>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}

      <div className="flex items-center justify-between border-t border-border/50 px-4 py-3 text-xs text-muted-foreground">
        <span className="font-mono tabular-nums">
          Página {data.page} de {data.totalPages} ({data.total} empresas)
        </span>
        <div className="flex items-center gap-2">
          {data.page > 1 && (
            <Link
              href={buildUrl(currentParams, { page: String(data.page - 1), selected: undefined })}
              className="inline-flex items-center gap-1 rounded-md border border-border/70 px-2.5 py-1.5 text-foreground hover:bg-muted"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Anterior
            </Link>
          )}
          {data.page < data.totalPages && (
            <Link
              href={buildUrl(currentParams, { page: String(data.page + 1), selected: undefined })}
              className="inline-flex items-center gap-1 rounded-md border border-border/70 px-2.5 py-1.5 text-foreground hover:bg-muted"
            >
              Siguiente
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
