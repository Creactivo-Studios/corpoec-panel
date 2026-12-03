import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import {
  exportEmpresasRows,
  formatEmpresasCsv,
} from "@/lib/queries/empresas";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const sp = request.nextUrl.searchParams;
  const rows = await exportEmpresasRows({
    q: sp.get("q") ?? undefined,
    rol: sp.get("rol") ?? undefined,
    estado: sp.get("estado") ?? undefined,
    rubro: sp.get("rubro") ?? undefined,
    ciudad: sp.get("ciudad") ?? undefined,
    canal: sp.get("canal") ?? undefined,
  });

  const csv = formatEmpresasCsv(rows);
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="empresas-corpoec.csv"',
      "Cache-Control": "no-store",
    },
  });
}
