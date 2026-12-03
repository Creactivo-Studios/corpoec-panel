import { queryB2b } from "@/lib/db/b2b";
import {
  WF02_CANDIDATES_CTE,
  WF02_ELIGIBLE_WHERE,
  WF02_ORDER_BY,
} from "@/lib/db/wf02-query";
import {
  OUTREACH_CANALES,
  OUTREACH_DIRECCIONES,
  OUTREACH_ESTADOS,
} from "@/lib/validation/schemas";

export interface Wf02CandidateRow {
  empresa_id: string;
  nombre: string;
  email_destino: string | null;
  whatsapp_valido: string | null;
  rubro: string;
  ciudad: string | null;
  estado_pipeline: string;
  paso_siguiente: number;
  ultimo_seguimiento_at: string | null;
}

export interface ScheduledFollowupRow {
  id: string;
  empresa_id: string;
  empresa_nombre: string;
  canal: string;
  paso_secuencia: number;
  estado: string;
  proximo_seguimiento_at: string;
  created_at: string;
}

export interface PausedCompanyRow {
  empresa_id: string;
  empresa_nombre: string;
  ultimo_paso: number;
  ultimo_envio_at: string;
}

export interface OutreachLogRow {
  id: string;
  empresa_id: string;
  empresa_nombre: string;
  canal: string;
  direccion: string;
  campana: string;
  paso_secuencia: number;
  asunto: string | null;
  resumen_contenido: string | null;
  estado: string;
  proximo_seguimiento_at: string | null;
  created_at: string;
}

export interface OutreachViewData {
  queue: Wf02CandidateRow[];
  scheduled: ScheduledFollowupRow[];
  paused: PausedCompanyRow[];
  log: OutreachLogRow[];
}

export interface OutreachLogFilters {
  canal?: string;
  direccion?: string;
  estado?: string;
}

export interface SqlExecutor {
  query: (
    sql: string,
    params: unknown[]
  ) => Promise<{ rows: Array<Record<string, unknown>>; rowCount: number | null }>;
}

const VALID_CANALES = new Set<string>(OUTREACH_CANALES);
const VALID_DIRECCIONES = new Set<string>(OUTREACH_DIRECCIONES);
const VALID_ESTADOS = new Set<string>(OUTREACH_ESTADOS);

export async function pauseFollowupInDb(
  client: SqlExecutor,
  empresaId: string
): Promise<number> {
  const res = await client.query(
    `UPDATE interacciones_outreach
     SET proximo_seguimiento_at = NULL
     WHERE empresa_id = $1 AND proximo_seguimiento_at IS NOT NULL`,
    [empresaId]
  );
  return res.rowCount ?? 0;
}

export async function reactivateFollowupInDb(
  client: SqlExecutor,
  empresaId: string
): Promise<boolean> {
  const res = await client.query(
    `UPDATE interacciones_outreach
     SET proximo_seguimiento_at = NOW()
     WHERE id = (
       SELECT i.id
       FROM interacciones_outreach i
       WHERE i.empresa_id = $1
         AND i.canal = 'email'
         AND i.direccion = 'saliente'
         AND i.estado <> 'fallido'
         AND i.paso_secuencia IN (1, 2)
         AND NOT EXISTS (
           SELECT 1 FROM interacciones_outreach r
           WHERE r.empresa_id = $1
             AND (r.direccion = 'entrante' OR r.estado = 'respondido')
         )
       ORDER BY i.created_at DESC
       LIMIT 1
     )
     RETURNING id`,
    [empresaId]
  );
  return (res.rowCount ?? res.rows.length) > 0;
}

export async function getOutreachView(
  filters: OutreachLogFilters
): Promise<OutreachViewData> {
  const logClauses: string[] = [];
  const logParams: unknown[] = [];

  if (filters.canal && VALID_CANALES.has(filters.canal)) {
    logParams.push(filters.canal);
    logClauses.push(`i.canal = $${logParams.length}`);
  }
  if (filters.direccion && VALID_DIRECCIONES.has(filters.direccion)) {
    logParams.push(filters.direccion);
    logClauses.push(`i.direccion = $${logParams.length}`);
  }
  if (filters.estado && VALID_ESTADOS.has(filters.estado)) {
    logParams.push(filters.estado);
    logClauses.push(`i.estado = $${logParams.length}`);
  }

  const logWhere = logClauses.length > 0 ? `WHERE ${logClauses.join(" AND ")}` : "";

  const [queueRes, scheduledRes, pausedRes, logRes] = await Promise.all([
    queryB2b<Wf02CandidateRow>(`
      ${WF02_CANDIDATES_CTE}
      SELECT
        empresa_id, nombre, email_destino, whatsapp_valido, rubro, ciudad,
        estado_pipeline, paso_siguiente, ultimo_seguimiento_at::text AS ultimo_seguimiento_at
      FROM candidatos
      WHERE ${WF02_ELIGIBLE_WHERE}
      ORDER BY ${WF02_ORDER_BY}
      LIMIT 40
    `),
    queryB2b<ScheduledFollowupRow>(`
      SELECT
        i.id, i.empresa_id, e.nombre AS empresa_nombre, i.canal,
        i.paso_secuencia, i.estado,
        i.proximo_seguimiento_at::text AS proximo_seguimiento_at,
        i.created_at::text AS created_at
      FROM interacciones_outreach i
      INNER JOIN empresas e ON e.id = i.empresa_id
      WHERE i.proximo_seguimiento_at IS NOT NULL
      ORDER BY i.proximo_seguimiento_at ASC
      LIMIT 100
    `),
    queryB2b<PausedCompanyRow>(`
      SELECT
        e.id AS empresa_id,
        e.nombre AS empresa_nombre,
        MAX(i.paso_secuencia) FILTER (WHERE i.canal = 'email' AND i.estado <> 'fallido') AS ultimo_paso,
        MAX(i.created_at)::text AS ultimo_envio_at
      FROM empresas e
      INNER JOIN interacciones_outreach i
        ON i.empresa_id = e.id AND i.direccion = 'saliente'
      WHERE e.estado_pipeline <> 'descartado'
      GROUP BY e.id, e.nombre
      HAVING
        BOOL_OR(i.canal = 'email' AND i.estado <> 'fallido' AND i.paso_secuencia IN (1, 2))
        AND MAX(i.paso_secuencia) FILTER (WHERE i.canal = 'email' AND i.estado <> 'fallido') < 3
        AND NOT COALESCE(BOOL_OR(i.proximo_seguimiento_at IS NOT NULL), FALSE)
        AND NOT EXISTS (
          SELECT 1 FROM interacciones_outreach r
          WHERE r.empresa_id = e.id
            AND (r.direccion = 'entrante' OR r.estado = 'respondido')
        )
      ORDER BY MAX(i.created_at) DESC
      LIMIT 50
    `),
    queryB2b<OutreachLogRow>(
      `SELECT
         i.id, i.empresa_id, e.nombre AS empresa_nombre, i.canal, i.direccion,
         i.campana, i.paso_secuencia, i.asunto, i.resumen_contenido, i.estado,
         i.proximo_seguimiento_at::text AS proximo_seguimiento_at,
         i.created_at::text AS created_at
       FROM interacciones_outreach i
       INNER JOIN empresas e ON e.id = i.empresa_id
       ${logWhere}
       ORDER BY i.created_at DESC
       LIMIT 100`,
      logParams
    ),
  ]);

  return {
    queue: queueRes.rows,
    scheduled: scheduledRes.rows,
    paused: pausedRes.rows,
    log: logRes.rows,
  };
}
