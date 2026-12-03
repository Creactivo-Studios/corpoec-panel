import Link from "next/link";
import { ArrowUpRight, Mail, MessageCircle, Send } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { DashboardSummary } from "@/lib/queries/dashboard";

interface OutreachKpiCardProps {
  summary: DashboardSummary;
}

export function OutreachKpiCard({ summary }: OutreachKpiCardProps) {
  return (
    <Card className="lg:col-span-5">
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="space-y-1">
          <CardTitle>Rendimiento Multicanal</CardTitle>
          <CardDescription>
            Envíos WF-02 por correo corporativo y WhatsApp Cloud
          </CardDescription>
        </div>
        <Link
          href="/outreach"
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-primary transition-opacity hover:opacity-80"
        >
          Gestionar cola
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-border/50 bg-background/50 p-3.5">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Mail className="h-3.5 w-3.5 text-info" />
              <span>Correos enviados</span>
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-foreground">
              {summary.emailsEnviados}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Fallidos: {summary.emailsFallidos}
            </p>
          </div>
          <div className="rounded-lg border border-border/50 bg-background/50 p-3.5">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <MessageCircle className="h-3.5 w-3.5 text-success" />
              <span>WhatsApp enviados</span>
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-foreground">
              {summary.whatsappEnviados}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Fallidos: {summary.whatsappFallidos}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-lg border border-border/50 bg-background/50 p-3.5">
          <div>
            <p className="text-xs text-muted-foreground">Tasa de respuesta</p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-foreground">
              {summary.responseRate}%
            </p>
          </div>
          <div className="text-right text-xs text-muted-foreground">
            <p className="font-mono tabular-nums text-foreground">
              {summary.repliedCompanies} respondidas
            </p>
            <p className="mt-0.5 font-mono tabular-nums">
              {summary.contactedCompanies} contactadas
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-primary/25 bg-primary/5 p-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-foreground">
              <Send className="h-3.5 w-3.5 text-primary" />
              <span>Listos para próximo lote WF-02</span>
            </div>
            <Badge variant="default" className="font-mono tabular-nums">
              {summary.listosWf02Total}
            </Badge>
          </div>
          <div className="mt-2 flex flex-wrap gap-2 text-xs text-muted-foreground">
            <Badge variant="info" className="font-mono tabular-nums">
              Con correo: {summary.listosWf02Correo}
            </Badge>
            <Badge variant="success" className="font-mono tabular-nums">
              Solo WhatsApp: {summary.listosWf02SoloWa}
            </Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
