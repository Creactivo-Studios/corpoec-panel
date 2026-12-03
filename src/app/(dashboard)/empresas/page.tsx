import { Suspense } from "react";
import { EmpresaDetailSheet } from "@/components/empresas/empresa-detail-sheet";
import { EmpresasFilters } from "@/components/empresas/empresas-filters";
import { EmpresasTable } from "@/components/empresas/empresas-table";
import { ErrorBoundary } from "@/components/shell/error-boundary";
import { Skeleton } from "@/components/ui/skeleton";
import { getEmpresaDetail, listEmpresas } from "@/lib/queries/empresas";

export const dynamic = "force-dynamic";

interface SearchParamsMap {
  q?: string;
  rol?: string;
  estado?: string;
  canal?: string;
  rubro?: string;
  ciudad?: string;
  page?: string;
  selected?: string;
}

function TableSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-28 rounded-xl" />
      <Skeleton className="h-96 rounded-xl" />
    </div>
  );
}

async function EmpresasContent({ sp }: { sp: SearchParamsMap }) {
  const filters = {
    q: sp.q,
    rol: sp.rol,
    estado: sp.estado,
    canal: sp.canal,
    rubro: sp.rubro,
    ciudad: sp.ciudad,
    page: sp.page ? Number(sp.page) : 1,
  };

  const [data, detail] = await Promise.all([
    listEmpresas(filters),
    sp.selected ? getEmpresaDetail(sp.selected) : Promise.resolve(null),
  ]);

  const currentParams: Record<string, string | undefined> = {
    q: sp.q,
    rol: sp.rol,
    estado: sp.estado,
    canal: sp.canal,
    rubro: sp.rubro,
    ciudad: sp.ciudad,
    page: sp.page,
  };

  return (
    <div className="space-y-4">
      <EmpresasFilters initial={filters} total={data.total} />
      <EmpresasTable data={data} currentParams={currentParams} />
      <EmpresaDetailSheet detail={detail} />
    </div>
  );
}

export default async function EmpresasPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsMap>;
}) {
  const sp = await searchParams;

  return (
    <div className="space-y-6">
      <header className="space-y-1.5">
        <h1 className="bg-gradient-to-b from-foreground to-foreground/75 bg-clip-text text-3xl font-bold tracking-tight text-transparent text-balance">
          Directorio de Empresas B2B
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground text-pretty leading-relaxed">
          Consulta, enriquece y edita empresas clientes y proveedores subcontratistas
          directamente sobre PostgreSQL sin depender de NocoDB.
        </p>
      </header>

      <ErrorBoundary title="Error al cargar el directorio B2B">
        <Suspense fallback={<TableSkeleton />}>
          <EmpresasContent sp={sp} />
        </Suspense>
      </ErrorBoundary>
    </div>
  );
}
