"use client";

import * as React from "react";
import { Menu, X } from "lucide-react";
import { SidebarNav } from "@/components/shell/sidebar-nav";

interface AppShellProps {
  userName: string;
  userEmail: string;
  children: React.ReactNode;
}

export function AppShell({ userName, userEmail, children }: AppShellProps) {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-60 shrink-0 border-r border-border/50 bg-card/60 backdrop-blur-md lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          <SidebarNav userName={userName} userEmail={userEmail} />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border/50 bg-background/85 px-4 backdrop-blur-md lg:hidden">
          <span className="font-serif text-xl font-bold tracking-tight">
            CorpoEC
          </span>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
            className="rounded-lg border border-border/60 p-2 text-foreground hover:bg-muted"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </header>

        {mobileOpen ? (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <div
              className="fixed inset-0 bg-background/80 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-10 w-64 border-r border-border/60 bg-popover">
              <SidebarNav
                userName={userName}
                userEmail={userEmail}
                onNavigate={() => setMobileOpen(false)}
              />
            </div>
          </div>
        ) : null}

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
