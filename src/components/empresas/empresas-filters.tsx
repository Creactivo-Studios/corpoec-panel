"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Download, Plus, RotateCcw, Search } from "lucide-react";
import { EmpresaFormDialog } from "@/components/empresas/empresa-form-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { PIPELINE_STATES, ROLES_EMPRESA } from "@/lib/validation/schemas";

interface EmpresasFiltersProps {
  initial: {
    q?: string;
    rol?: string;
    estado?: string;
    canal?: string;
    rubro?: string;
    ciudad?: string;
  };
  total: number;
}

export function EmpresasFilters({ initial, total }: EmpresasFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [q, setQ] = React.useState(initial.q ?? "");
  const [rol, setRol] = React.useState(initial.rol ?? "");
  const [estado, setEstado] = React.useState(initial.estado ?? "");
  const [canal, setCanal] = React.useState(initial.canal ?? "todos");
  const [rubro, setRubro] = React.useState(initial.rubro ?? "");
  const [ciudad, setCiudad] = React.useState(initial.ciudad ?? "");

  const applyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (rol) params.set("rol", rol);
    if (estado) params.set("estado", estado);
    if (canal && canal !== "todos") params.set("canal", canal);
    if (rubro.trim()) params.set("rubro", rubro.trim());
    if (ciudad.trim()) params.set("ciudad", ciudad.trim());
    router.push(`/empresas${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const resetFilters = () => {
    setQ("");
    setRol("");
    setEstado("");
    setCanal("todos");
    setRubro("");
    setCiudad("");
    router.push("/empresas");
  };

  const exportParams = new URLSearchParams(searchParams.toString());
  exportParams.delete("page");
  exportParams.delete("selected");
  const exportHref = `/api/empresas/export${exportParams.toString() ? `?${exportParams.toString()}` : ""}`;

  return (
    <div className="rounded-xl border border-border/50 bg-card/80 p-4 backdrop-blur-md">
      <form onSubmit={applyFilters} className="grid gap-3 md:grid-cols-6">
        <div className="relative md:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar empresa, RIF, correo o rubro" className="pl-9" />
        </div>
        <NativeSelect value={rol} onChange={(e) => setRol(e.target.value)}>
          <option value="">Todos los roles</option>
          {ROLES_EMPRESA.map((item) => (
            <option key={item} value={item}>{item.replaceAll("_", " ")}</option>
          ))}
        </NativeSelect>
        <NativeSelect value={estado} onChange={(e) => setEstado(e.target.value)}>
          <option value="">Todos los estados</option>
          {PIPELINE_STATES.map((item) => (
            <option key={item} value={item}>{item.replaceAll("_", " ")}</option>
          ))}
        </NativeSelect>
        <NativeSelect value={canal} onChange={(e) => setCanal(e.target.value)}>
          <option value="todos">Todos los canales</option>
          <option value="listos_wf02">Listos WF-02</option>
          <option value="con_correo">Con correo</option>
          <option value="con_whatsapp">Con WhatsApp móvil</option>
          <option value="sin_canal">Sin canal directo</option>
        </NativeSelect>
        <div className="flex gap-2">
          <Button type="submit" className="flex-1">Filtrar</Button>
          <Button type="button" variant="outline" size="icon" onClick={resetFilters} aria-label="Limpiar filtros">
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>
        <Input value={rubro} onChange={(e) => setRubro(e.target.value)} placeholder="Filtrar por rubro" className="md:col-span-2" />
        <Input value={ciudad} onChange={(e) => setCiudad(e.target.value)} placeholder="Filtrar por ciudad" className="md:col-span-2" />
        <div className="flex flex-wrap items-center justify-end gap-2 md:col-span-2">
          <span className="mr-auto font-mono text-xs tabular-nums text-muted-foreground">{total} registros</span>
          <a href={exportHref} className="inline-flex h-9 items-center gap-2 rounded-lg border border-border/70 px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted">
            <Download className="h-3.5 w-3.5" />
            Exportar CSV
          </a>
          <Button size="sm" onClick={() => setDialogOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Nueva empresa
          </Button>
        </div>
      </form>
      <EmpresaFormDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>
  );
}
