import Link from "next/link";
import { ArrowUpRight, Reply } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { RecentReply } from "@/lib/queries/dashboard";
import { formatDateVE } from "@/lib/utils";

interface RecentRepliesCardProps {
  replies: RecentReply[];
}

export function RecentRepliesCard({ replies }: RecentRepliesCardProps) {
  return (
    <Card className="lg:col-span-12">
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2">
            <Reply className="h-4 w-4 text-primary" />
            Respuestas Recientes de Clientes B2B
          </CardTitle>
          <CardDescription>
            Interacciones entrantes o respondidas registradas en corpoec_b2b
          </CardDescription>
        </div>
        <Link
          href="/outreach"
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-primary hover:opacity-80"
        >
          Ver bitácora
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </CardHeader>
      <CardContent>
        {replies.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border/70 p-6 text-center text-sm text-muted-foreground">
            Aún no hay respuestas registradas en la bitácora de outreach.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {replies.map((item) => (
              <Link
                key={item.id}
                href={`/empresas?selected=${item.empresa_id}`}
                className="flex flex-col justify-between gap-2 rounded-lg border border-border/50 bg-background/50 p-3.5 transition-colors hover:border-primary/40 hover:bg-muted/40"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-foreground">
                      {item.empresa_nombre}
                    </span>
                    <Badge
                      variant={item.canal === "whatsapp" ? "success" : "info"}
                    >
                      {item.canal}
                    </Badge>
                  </div>
                  <p className="line-clamp-2 text-xs text-muted-foreground text-pretty leading-relaxed">
                    {item.resumen_contenido ?? item.asunto ?? "Sin resumen disponible"}
                  </p>
                </div>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {formatDateVE(item.created_at)}
                </span>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
