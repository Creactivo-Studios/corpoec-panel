"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, UserCheck } from "lucide-react";
import {
  addContactoAction,
  deleteContactoAction,
} from "@/app/(dashboard)/empresas/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { ContactoRow } from "@/lib/queries/empresas";

interface EmpresaContactosSectionProps {
  empresaId: string;
  contactos: ContactoRow[];
}

export function EmpresaContactosSection({
  empresaId,
  contactos,
}: EmpresaContactosSectionProps) {
  const router = useRouter();
  const [esPrincipal, setEsPrincipal] = React.useState(contactos.length === 0);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const formRef = React.useRef<HTMLFormElement>(null);

  const handleAdd = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);

    const res = await addContactoAction({
      empresa_id: empresaId,
      nombre: String(fd.get("nombre") ?? ""),
      cargo: String(fd.get("cargo") ?? ""),
      email: String(fd.get("email") ?? ""),
      whatsapp_e164: String(fd.get("whatsapp_e164") ?? ""),
      es_principal: esPrincipal,
    });

    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? "No se pudo agregar el contacto");
      return;
    }

    formRef.current?.reset();
    setEsPrincipal(false);
    router.refresh();
  };

  const handleDelete = async (id: string) => {
    setBusy(true);
    await deleteContactoAction({ id, empresa_id: empresaId });
    setBusy(false);
    router.refresh();
  };

  return (
    <div className="space-y-5">
      <div className="space-y-2.5">
        {contactos.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border/70 p-4 text-center text-xs text-muted-foreground">
            Esta empresa aún no tiene contactos registrados.
          </p>
        ) : (
          contactos.map((c) => (
            <div
              key={c.id}
              className="flex items-start justify-between gap-3 rounded-lg border border-border/60 bg-background/50 p-3.5"
            >
              <div className="space-y-1 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-foreground">
                    {c.nombre ?? "Sin nombre"}
                  </span>
                  {c.es_principal && (
                    <Badge variant="default">
                      <UserCheck className="mr-1 h-3 w-3" />
                      Principal
                    </Badge>
                  )}
                </div>
                {c.cargo && <p className="text-muted-foreground">{c.cargo}</p>}
                {c.email && (
                  <p className="font-mono text-foreground">{c.email}</p>
                )}
                {c.whatsapp_e164 && (
                  <p className="font-mono text-muted-foreground">
                    {c.whatsapp_e164}
                  </p>
                )}
              </div>
              <Button
                variant="ghost"
                size="icon"
                disabled={busy}
                onClick={() => handleDelete(c.id)}
                aria-label="Eliminar contacto"
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          ))
        )}
      </div>

      <form
        ref={formRef}
        onSubmit={handleAdd}
        className="space-y-3 rounded-lg border border-border/60 bg-card/60 p-4"
      >
        <h3 className="text-sm font-semibold text-foreground">
          Agregar contacto
        </h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Input name="nombre" required placeholder="Nombre completo" />
          <Input name="cargo" placeholder="Cargo (ej. Jefe de Compras)" />
          <Input name="email" type="email" placeholder="correo@empresa.com" />
          <Input
            name="whatsapp_e164"
            placeholder="+584141234567"
            className="font-mono"
          />
        </div>
        <label className="flex items-center gap-2 text-xs text-foreground">
          <Switch checked={esPrincipal} onCheckedChange={setEsPrincipal} />
          Marcar como contacto principal
        </label>
        {error && <p className="text-xs text-destructive">{error}</p>}
        <Button type="submit" size="sm" disabled={busy}>
          <Plus className="h-3.5 w-3.5" />
          Guardar contacto
        </Button>
      </form>
    </div>
  );
}
