import { ExternalLink, Inbox, MessageSquare, WifiOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { ChatwootSummary } from "@/lib/queries/dashboard";
import { formatDateVE } from "@/lib/utils";

interface ChatwootMonitorCardProps {
  summary: ChatwootSummary;
}

export function ChatwootMonitorCard({ summary }: ChatwootMonitorCardProps) {
  const baseUrl =
    process.env.NEXT_PUBLIC_CHATWOOT_URL?.replace(/\/$/, "") ??
    "https://chat.corpoec.com";

  return (
    <Card className="lg:col-span-8">
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2">
            <Inbox className="h-4 w-4 text-primary" />
            Monitor Chatwoot (Solo lectura)
          </CardTitle>
          <CardDescription>
            Métricas en vivo sin intervenir la operación en web, móvil ni bots futuros
          </CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={summary.connected ? "success" : "warning"}>
            {summary.connected ? "Conectado RO" : "Degradado"}
          </Badge>
          <a
            href={baseUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-md border border-border/70 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted"
          >
            Abrir Chatwoot
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {!summary.connected ? (
          <div className="flex items-start gap-3 rounded-lg border border-warning/30 bg-warning/10 p-4 text-sm">
            <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            <div className="space-y-1">
              <p className="font-medium text-foreground">
                Base de datos de monitoreo de Chatwoot no disponible en este momento
              </p>
              <p className="text-xs text-muted-foreground text-pretty leading-relaxed">
                El CRM B2B continúa operando con normalidad y Chatwoot sigue activo en{" "}
                {baseUrl} y en su aplicación móvil.
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              {summary.inboxes.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No se encontraron bandejas activas en la cuenta {summary.accountId}.
                </p>
              ) : (
                summary.inboxes.map((inbox) => (
                  <div
                    key={inbox.id}
                    className="rounded-lg border border-border/50 bg-background/50 p-3.5"
                  >
                    <p className="truncate text-sm font-semibold text-foreground">
                      {inbox.name}
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2 font-mono text-xs tabular-nums">
                      <Badge variant="default">Abiertas: {inbox.open_count}</Badge>
                      <Badge variant="warning">Pendientes: {inbox.pending_count}</Badge>
                      <Badge variant="muted">
                        Sin asignar: {inbox.unassigned_count}
                      </Badge>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground">
                Últimos mensajes entrantes
              </p>
              {summary.recentMessages.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Sin mensajes entrantes registrados todavía.
                </p>
              ) : (
                <ul className="space-y-2">
                  {summary.recentMessages.map((msg) => (
                    <li key={msg.id}>
                      <a
                        href={`${baseUrl}/app/accounts/${summary.accountId}/conversations/${msg.conversation_display_id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-start justify-between gap-3 rounded-lg border border-border/40 bg-background/40 p-3 transition-colors hover:border-primary/40 hover:bg-muted/40"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <MessageSquare className="h-3.5 w-3.5 text-primary" />
                            <span className="text-sm font-medium text-foreground">
                              {msg.sender_name}
                            </span>
                            <Badge variant="secondary">{msg.inbox_name}</Badge>
                          </div>
                          <p className="truncate text-xs text-muted-foreground">
                            {msg.content}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                          {formatDateVE(msg.created_at)}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
