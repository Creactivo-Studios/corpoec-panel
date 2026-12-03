"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { EmpresaContactosSection } from "@/components/empresas/empresa-contactos-section";
import { EmpresaEditForm } from "@/components/empresas/empresa-edit-form";
import { EmpresaHistorialSection } from "@/components/empresas/empresa-historial-section";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { EmpresaDetail } from "@/lib/queries/empresas";

interface EmpresaDetailSheetProps {
  detail: EmpresaDetail | null;
}

export function EmpresaDetailSheet({ detail }: EmpresaDetailSheetProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleClose = (open: boolean) => {
    if (open) return;
    const next = new URLSearchParams(searchParams.toString());
    next.delete("selected");
    router.push(`/empresas${next.toString() ? `?${next.toString()}` : ""}`);
  };

  if (!detail) return null;

  const { empresa, contactos, interacciones } = detail;

  return (
    <Sheet open={true} onOpenChange={handleClose}>
      <SheetHeader>
        <SheetTitle>{empresa.nombre}</SheetTitle>
        <SheetDescription>
          {empresa.rubro}
          {empresa.ciudad ? ` en ${empresa.ciudad}` : ""}
        </SheetDescription>
        <div className="flex flex-wrap gap-2 pt-1">
          <Badge variant="default">
            {empresa.estado_pipeline.replaceAll("_", " ")}
          </Badge>
          <Badge variant="secondary">{empresa.rol.replaceAll("_", " ")}</Badge>
          <Badge variant="muted">Fuente: {empresa.fuente_scrap}</Badge>
        </div>
      </SheetHeader>

      <Tabs defaultValue="datos" className="flex-1">
        <TabsList>
          <TabsTrigger value="datos">Datos operativos</TabsTrigger>
          <TabsTrigger value="contactos">
            Contactos ({contactos.length})
          </TabsTrigger>
          <TabsTrigger value="historial">
            Outreach ({interacciones.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="datos">
          <EmpresaEditForm empresa={empresa} />
        </TabsContent>

        <TabsContent value="contactos">
          <EmpresaContactosSection
            empresaId={empresa.id}
            contactos={contactos}
          />
        </TabsContent>

        <TabsContent value="historial">
          <EmpresaHistorialSection
            empresaId={empresa.id}
            interacciones={interacciones}
            hasActiveFollowup={detail.hasActiveFollowup}
            canReactivateFollowup={detail.canReactivateFollowup}
          />
        </TabsContent>
      </Tabs>
    </Sheet>
  );
}
