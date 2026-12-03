"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  Database,
  ExternalLink,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Send,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { logoutAction } from "@/app/login/actions";

const NAV_ITEMS = [
  { href: "/", label: "Resumen", icon: LayoutDashboard },
  { href: "/empresas", label: "Empresas", icon: Building2 },
  { href: "/outreach", label: "Outreach", icon: Send },
  { href: "/licitaciones", label: "Licitaciones", icon: FileSpreadsheet },
  { href: "/control", label: "Centro de Control", icon: Database },
];

export interface SidebarNavProps {
  userName: string;
  userEmail: string;
  onNavigate?: () => void;
}

export function SidebarNav({
  userName,
  userEmail,
  onNavigate,
}: SidebarNavProps) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <div className="px-2 pt-1">
          <div className="font-serif text-2xl font-bold tracking-tight text-foreground">
            CorpoEC
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Operaciones B2B
          </p>
        </div>

        <nav className="space-y-1" aria-label="Navegación principal">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={false}
                onClick={onNavigate}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary/15 text-primary border border-primary/30"
                    : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="space-y-1 pt-2">
          <p className="px-3 text-xs font-medium text-muted-foreground">
            Plataformas conectadas
          </p>
          <a
            href="https://n8n.corpoec.com"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-lg px-3 py-2 text-xs text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
          >
            <span>n8n Automatización</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <a
            href="https://chat.corpoec.com"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-lg px-3 py-2 text-xs text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
          >
            <span>Chatwoot WhatsApp</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      <div className="space-y-3 border-t border-border/50 pt-4">
        <div className="px-2">
          <p className="truncate text-sm font-medium text-foreground">
            {userName}
          </p>
          <p className="truncate font-mono text-xs text-muted-foreground">
            {userEmail}
          </p>
        </div>
        <form action={logoutAction}>
          <button
            type="submit"
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-destructive active:scale-95"
          >
            <LogOut className="h-3.5 w-3.5" />
            Cerrar sesión
          </button>
        </form>
      </div>
    </div>
  );
}
