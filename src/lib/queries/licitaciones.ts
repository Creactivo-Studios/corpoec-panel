import { z } from "zod";
import { queryB2b } from "@/lib/db/b2b";
import { calculateClientOffer } from "@/lib/validation/schemas";

export interface LicitacionListItem {
  id: string;
  empresa_cliente_id: string | null;
  cliente_nombre: string | null;
  codigo_externo: string | null;
  titulo: string;
  rubro_requerido: string;
  ejecucion_tipo: string;
  prioridad: string;
  fecha_limite: string | null;
  estado: string;
  cotizaciones_count: number;
  mejor_oferta: string | null;
  created_at: string;
}

export interface CotizacionRow {
  id: string;
  licitacion_id: string;
  empresa_proveedor_id: string;
  proveedor_nombre: string;
  proveedor_ciudad: string | null;
  monto_costo_proveedor: string | null;
  margen_porcentaje: string | null;
  monto_oferta_cliente: string | null;
  tiempo_entrega_dias: number | null;
  estado: string;
  notas: string | null;
  updated_at: string;
}

export interface LicitacionDetail {
  id: string;
  empresa_cliente_id: string | null;
  cliente_nombre: string | null;
  codigo_externo: string | null;
  titulo: string;
  rubro_requerido: string;
  descripcion_alcance: string | null;
  ejecucion_tipo: string;
  prioridad: string;
  fecha_limite: string | null;
  estado: string;
  carpeta_adjuntos_url: string | null;
  created_at: string;
  updated_at: string;
  cotizaciones: CotizacionRow[];
}

export interface EmpresaOption {
  id: string;
  nombre: string;
  rol: string;
  ciudad: string | null;
}

export interface TxSqlExecutor {
  query: (
    sql: string,
    params: unknown[]
  ) => Promise<{ rows: Array<Record<string, unknown>>; rowCount: number | null }>;
}

export function resolveClientOffer(
  cost: number | null | undefined,
  marginPercent: number,
  manualOffer: number | null | undefined
): number | null {
  if (manualOffer !== null && manualOffer !== undefined && Number.isFinite(manualOffer)) {
    return Math.round(manualOffer * 100) / 100;
  }
  if (cost !== null && cost !== undefined && Number.isFinite(cost)) {
    return calculateClientOffer(cost, marginPercent);
  }
  return null;
}

export async function selectWinningCotizacionInTx(
  client: TxSqlExecutor,
  params: { licitacion_id: string; cotizacion_id: string }
): Promise<void> {
  const winRes = await client.query(
    `UPDATE cotizaciones_proveedores
     SET estado = 'seleccionada'
     WHERE id = $1 AND licitacion_id = $2
     RETURNING id`,
    [params.cotizacion_id, params.licitacion_id]
  );

  if ((winRes.rowCount ?? winRes.rows.length) === 0) {
    throw new Error("Cotización no encontrada para esta licitación");
  }

  await client.query(
    `UPDATE cotizaciones_proveedores
     SET estado = 'descartada'
     WHERE licitacion_id = $1
       AND id <> $2
       AND estado IN ('solicitada', 'recibida', 'seleccionada')`,
    [params.licitacion_id, params.cotizacion_id]
  );

  await client.query(
    `UPDATE licitaciones
     SET estado = 'oferta_enviada'
     WHERE id = $1
       AND estado IN ('nueva', 'buscando_proveedores', 'cotizando')`,
    [params.licitacion_id]
  );
}

export async function listLicitaciones(): Promise<LicitacionListItem[]> {
  const res = await queryB2b<
    Omit<LicitacionListItem, "cotizaciones_count"> & { cotizaciones_count: string }
  >(`
    SELECT
      l.id,
      l.empresa_cliente_id,
      c.nombre AS cliente_nombre,
      l.codigo_externo,
      l.titulo,
      l.rubro_requerido,
      l.ejecucion_tipo,
      l.prioridad,
      l.fecha_limite::text AS fecha_limite,
      l.estado,
      COUNT(q.id)::text AS cotizaciones_count,
      MIN(q.monto_oferta_cliente) FILTER (WHERE q.estado <> 'descartada')::text AS mejor_oferta,
      l.created_at::text AS created_at
    FROM licitaciones l
    LEFT JOIN empresas c ON c.id = l.empresa_cliente_id
    LEFT JOIN cotizaciones_proveedores q ON q.licitacion_id = l.id
    GROUP BY l.id, c.nombre
    ORDER BY
      CASE l.prioridad WHEN 'alta' THEN 1 WHEN 'media' THEN 2 ELSE 3 END ASC,
      l.fecha_limite ASC NULLS LAST,
      l.created_at DESC
    LIMIT 100
  `);

  return res.rows.map((r) => ({
    ...r,
    cotizaciones_count: Number(r.cotizaciones_count),
  }));
}

export async function getLicitacionDetail(
  id: string
): Promise<LicitacionDetail | null> {
  if (!z.string().uuid().safeParse(id).success) {
    return null;
  }

  const [licRes, cotRes] = await Promise.all([
    queryB2b<Omit<LicitacionDetail, "cotizaciones">>(
      `SELECT
         l.id, l.empresa_cliente_id, c.nombre AS cliente_nombre,
         l.codigo_externo, l.titulo, l.rubro_requerido, l.descripcion_alcance,
         l.ejecucion_tipo, l.prioridad, l.fecha_limite::text AS fecha_limite,
         l.estado, l.carpeta_adjuntos_url,
         l.created_at::text AS created_at, l.updated_at::text AS updated_at
       FROM licitaciones l
       LEFT JOIN empresas c ON c.id = l.empresa_cliente_id
       WHERE l.id = $1
       LIMIT 1`,
      [id]
    ),
    queryB2b<CotizacionRow>(
      `SELECT
         q.id, q.licitacion_id, q.empresa_proveedor_id,
         p.nombre AS proveedor_nombre, p.ciudad AS proveedor_ciudad,
         q.monto_costo_proveedor::text AS monto_costo_proveedor,
         q.margen_porcentaje::text AS margen_porcentaje,
         q.monto_oferta_cliente::text AS monto_oferta_cliente,
         q.tiempo_entrega_dias, q.estado, q.notas,
         q.updated_at::text AS updated_at
       FROM cotizaciones_proveedores q
       INNER JOIN empresas p ON p.id = q.empresa_proveedor_id
       WHERE q.licitacion_id = $1
       ORDER BY
         CASE q.estado WHEN 'seleccionada' THEN 0 WHEN 'recibida' THEN 1 WHEN 'solicitada' THEN 2 ELSE 3 END ASC,
         q.monto_oferta_cliente ASC NULLS LAST`,
      [id]
    ),
  ]);

  const lic = licRes.rows[0];
  if (!lic) return null;
  return { ...lic, cotizaciones: cotRes.rows };
}

export async function listEmpresasOptions(
  roleFilter: "clientes" | "proveedores"
): Promise<EmpresaOption[]> {
  const roles =
    roleFilter === "clientes"
      ? ["cliente_objetivo", "ambos"]
      : ["proveedor_subcontrato", "ambos"];
  const res = await queryB2b<EmpresaOption>(
    `SELECT id, nombre, rol, ciudad
     FROM empresas
     WHERE rol = ANY($1::text[])
     ORDER BY nombre ASC
     LIMIT 300`,
    [roles]
  );
  return res.rows;
}
