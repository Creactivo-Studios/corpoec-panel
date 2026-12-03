import { Database, ExternalLink, WifiOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { DatabaseHealthReport } from "@/lib/queries/control";
import { formatBytes } from "@/lib/utils";

interface DbMonitorCardProps {
  health: DatabaseHealthReport;
}

export function DbMonitorCard({ health }: DbMonitorCardProps) {
  return (
    <Card className="lg:col-span-7">
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2">
            <Database className="h-4 w-4 text-primary" />
            Monitor de Bases de Datos PostgreSQL
          </CardTitle>
          <CardDescription>
            Salud, latencia, conteo de registros y volumen en disco
          </CardDescription>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="https://n8n.corpoec.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-md border border-border/70 px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted"
          >
            n8n
            <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href="https://chat.corpoec.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-md border border-border/70 px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted"
          >
            Chatwoot
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-foreground">corpoec_b2b (Lectura y escritura)</h3>
            <div className="flex gap-2 font-mono text-xs">
              <Badge variant="success">Ping {health.b2b.latencyMs} ms</Badge>
              <Badge variant="secondary">{formatBytes(health.b2b.totalSizeBytes)}</Badge>
            </div>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tabla</TableHead>
                <TableHead className="text-right">Filas exactas</TableHead>
                <TableHead className="text-right">Tamaño total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {health.b2b.tables.map((t) => (
                <TableRow key={t.tableName}>
                  <TableCell className="font-mono text-xs text-foreground">{t.tableName}</TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">{t.rowCount}</TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums text-muted-foreground">
                    {formatBytes(t.sizeBytes)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-foreground">chatwoot_postgres (Solo lectura)</h3>
            {health.chatwoot.connected ? (
              <div className="flex gap-2 font-mono text-xs">
                <Badge variant="success">Ping {health.chatwoot.latencyMs} ms</Badge>
                <Badge variant="secondary">
                  {formatBytes(health.chatwoot.totalSizeBytes ?? 0)}
                </Badge>
              </div>
            ) : (
              <Badge variant="warning">Degradado</Badge>
            )}
          </div>

          {!health.chatwoot.connected ? (
            <div className="flex items-center gap-2.5 rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs text-muted-foreground">
              <WifiOff className="h-4 w-4 shrink-0 text-warning" />
              <span>
                Conexión de telemetría a Chatwoot no disponible. La aplicación Chatwoot
                en web y móvil continúa funcionando de forma independiente.
              </span>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tabla</TableHead>
                  <TableHead className="text-right">Filas estimadas</TableHead>
                  <TableHead className="text-right">Tamaño total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {health.chatwoot.tables.map((t) => (
                  <TableRow key={t.tableName}>
                    <TableCell className="font-mono text-xs text-foreground">{t.tableName}</TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">{t.rowCount}</TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums text-muted-foreground">
                      {formatBytes(t.sizeBytes)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
