"use client";

import Link from "next/link";
import { OutreachLogTab } from "@/components/outreach/outreach-log-tab";
import { OutreachScheduledTab } from "@/components/outreach/outreach-scheduled-tab";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { OutreachLogFilters, OutreachViewData } from "@/lib/queries/outreach";

interface OutreachTabsProps {
  data: OutreachViewData;
  initialTab: string;
  filters: OutreachLogFilters;
}

export function OutreachTabs({ data, initialTab, filters }: OutreachTabsProps) {
  return (
    <Tabs defaultValue={initialTab}>
      <TabsList>
        <TabsTrigger value="cola">Cola próxima WF-02 ({data.queue.length})</TabsTrigger>
        <TabsTrigger value="seguimientos">
          Seguimientos programados ({data.scheduled.length})
        </TabsTrigger>
        <TabsTrigger value="bitacora">Bitácora completa ({data.log.length})</TabsTrigger>
      </TabsList>

      <TabsContent value="cola">
        <div className="rounded-xl border border-border/50 bg-card/80">
          {data.queue.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">
              No hay empresas elegibles en cola para el próximo lote WF-02.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Orden</TableHead>
                  <TableHead>Empresa</TableHead>
                  <TableHead>Destino activo</TableHead>
                  <TableHead>Paso siguiente</TableHead>
                  <TableHead>Pipeline</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.queue.map((item, idx) => (
                  <TableRow key={item.empresa_id}>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {idx < 20 ? `Lote #${idx + 1}` : `Espera #${idx + 1}`}
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/empresas?selected=${item.empresa_id}`}
                        className="font-medium text-foreground hover:text-primary"
                      >
                        {item.nombre}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {item.rubro} {item.ciudad ? `(${item.ciudad})` : ""}
                      </p>
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {item.email_destino ? (
                        <Badge variant="info">{item.email_destino}</Badge>
                      ) : (
                        <Badge variant="success">{item.whatsapp_valido}</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="default">Paso {item.paso_siguiente}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{item.estado_pipeline}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </TabsContent>

      <TabsContent value="seguimientos">
        <OutreachScheduledTab scheduled={data.scheduled} paused={data.paused} />
      </TabsContent>

      <TabsContent value="bitacora">
        <OutreachLogTab log={data.log} filters={filters} />
      </TabsContent>
    </Tabs>
  );
}
