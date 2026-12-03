import { queryB2b } from "@/lib/db/b2b";
import { queryChatwoot } from "@/lib/db/chatwoot";
import { Wf01TriggerSchema } from "@/lib/validation/schemas";

export interface QuotaStatus {
  monthKey: string;
  requestsUsed: number;
  monthlyLimit: number;
}

export interface TableHealthMetric {
  tableName: string;
  rowCount: number;
  sizeBytes: number;
}

export interface DatabaseHealthReport {
  b2b: {
    connected: boolean;
    latencyMs: number;
    totalSizeBytes: number;
    tables: TableHealthMetric[];
  };
  chatwoot: {
    connected: boolean;
    latencyMs: number | null;
    totalSizeBytes: number | null;
    tables: TableHealthMetric[];
  };
  quota: QuotaStatus;
}

export type TriggerWf01Code =
  | "COMPLETED"
  | "IN_PROGRESS"
  | "QUOTA_EXCEEDED"
  | "VALIDATION_ERROR"
  | "UPSTREAM_ERROR";

export interface TriggerWf01Result {
  ok: boolean;
  code: TriggerWf01Code;
  message: string;
  quota?: QuotaStatus;
}

export interface TriggerWf01Deps {
  getQuota?: () => Promise<QuotaStatus>;
  fetchFn?: typeof fetch;
  formUrl?: string;
  timeoutMs?: number;
}

const DEFAULT_WF01_URL =
  "http://n8n:5678/form/193fcc18-0942-476f-8c9a-209b3d1e9245";

export async function getGooglePlacesQuota(): Promise<QuotaStatus> {
  const fallbackMonth = new Date().toISOString().slice(0, 7);
  try {
    const res = await queryB2b<{
      month_key: string;
      requests_used: number;
      monthly_limit: number;
    }>(`
      SELECT month_key, requests_used, monthly_limit
      FROM api_quota_usage
      WHERE service = 'google_places_text_search'
        AND month_key = TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM')
      LIMIT 1
    `);
    const row = res.rows[0];
    return {
      monthKey: row?.month_key ?? fallbackMonth,
      requestsUsed: row?.requests_used ?? 0,
      monthlyLimit: row?.monthly_limit ?? 950,
    };
  } catch {
    return { monthKey: fallbackMonth, requestsUsed: 0, monthlyLimit: 950 };
  }
}

export async function executeWf01Trigger(
  rawInput: unknown,
  deps: TriggerWf01Deps = {}
): Promise<TriggerWf01Result> {
  const parsed = Wf01TriggerSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message:
        parsed.error.issues[0]?.message ?? "Parámetros de búsqueda inválidos",
    };
  }

  const getQuota = deps.getQuota ?? getGooglePlacesQuota;
  const quota = await getQuota();
  if (quota.requestsUsed >= quota.monthlyLimit) {
    return {
      ok: false,
      code: "QUOTA_EXCEEDED",
      message: `Cuota mensual agotada (${quota.requestsUsed} de ${quota.monthlyLimit} consultas en ${quota.monthKey}). Espera al próximo mes UTC o ajusta el límite.`,
      quota,
    };
  }

  const fetchFn = deps.fetchFn ?? fetch;
  const formUrl =
    deps.formUrl ?? process.env.N8N_WF01_FORM_URL ?? DEFAULT_WF01_URL;
  const timeoutMs = deps.timeoutMs ?? 30_000;

  const body = new URLSearchParams({
    rol: parsed.data.rol,
    rubro: parsed.data.rubro,
    ciudad: parsed.data.ciudad,
    limite: String(parsed.data.limite),
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchFn(formUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
      signal: controller.signal,
    });

    if (!response.ok) {
      return {
        ok: false,
        code: "UPSTREAM_ERROR",
        message: `n8n devolvió estado HTTP ${response.status}. Verifica WF-01 antes de reintentar.`,
        quota,
      };
    }

    return {
      ok: true,
      code: "COMPLETED",
      message: `Búsqueda ejecutada para "${parsed.data.rubro}" en ${parsed.data.ciudad}. Revisa los nuevos registros en el directorio.`,
      quota,
    };
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return {
        ok: true,
        code: "IN_PROGRESS",
        message:
          "La búsqueda sigue ejecutándose en n8n (más de 30s). No vuelvas a enviarla; recarga el directorio en unos instantes.",
        quota,
      };
    }

    return {
      ok: false,
      code: "UPSTREAM_ERROR",
      message:
        "No se pudo conectar con el servicio interno de n8n para disparar WF-01.",
      quota,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function getDatabaseHealth(): Promise<DatabaseHealthReport> {
  const b2bStart = Date.now();
  const [b2bCountsRes, b2bSizesRes, b2bDbSizeRes, quota] = await Promise.all([
    queryB2b<{
      empresas: string;
      contactos: string;
      interacciones_outreach: string;
      licitaciones: string;
      cotizaciones_proveedores: string;
      api_quota_usage: string;
    }>(`
      SELECT
        (SELECT COUNT(*)::text FROM empresas) AS empresas,
        (SELECT COUNT(*)::text FROM contactos) AS contactos,
        (SELECT COUNT(*)::text FROM interacciones_outreach) AS interacciones_outreach,
        (SELECT COUNT(*)::text FROM licitaciones) AS licitaciones,
        (SELECT COUNT(*)::text FROM cotizaciones_proveedores) AS cotizaciones_proveedores,
        (SELECT COUNT(*)::text FROM api_quota_usage) AS api_quota_usage
    `),
    queryB2b<{ table_name: string; size_bytes: string }>(`
      SELECT relname AS table_name, pg_total_relation_size(relid)::text AS size_bytes
      FROM pg_catalog.pg_statio_user_tables
      WHERE relname IN (
        'empresas', 'contactos', 'interacciones_outreach',
        'licitaciones', 'cotizaciones_proveedores', 'api_quota_usage'
      )
      ORDER BY pg_total_relation_size(relid) DESC
    `),
    queryB2b<{ db_size: string }>(
      "SELECT pg_database_size(current_database())::text AS db_size"
    ),
    getGooglePlacesQuota(),
  ]);
  const b2bLatencyMs = Date.now() - b2bStart;

  const countsRow = b2bCountsRes.rows[0];
  const countMap: Record<string, number> = {
    empresas: Number(countsRow?.empresas ?? 0),
    contactos: Number(countsRow?.contactos ?? 0),
    interacciones_outreach: Number(countsRow?.interacciones_outreach ?? 0),
    licitaciones: Number(countsRow?.licitaciones ?? 0),
    cotizaciones_proveedores: Number(countsRow?.cotizaciones_proveedores ?? 0),
    api_quota_usage: Number(countsRow?.api_quota_usage ?? 0),
  };

  const b2bTables: TableHealthMetric[] = b2bSizesRes.rows.map((r) => ({
    tableName: r.table_name,
    rowCount: countMap[r.table_name] ?? 0,
    sizeBytes: Number(r.size_bytes),
  }));

  const cwStart = Date.now();
  const cwSizes = await queryChatwoot<{
    table_name: string;
    row_count: string;
    size_bytes: string;
    db_size: string;
  }>(`
    SELECT
      s.relname AS table_name,
      COALESCE(c.reltuples, 0)::bigint::text AS row_count,
      pg_total_relation_size(s.relid)::text AS size_bytes,
      pg_database_size(current_database())::text AS db_size
    FROM pg_catalog.pg_statio_user_tables s
    INNER JOIN pg_catalog.pg_class c ON c.oid = s.relid
    WHERE s.relname IN ('conversations', 'messages', 'contacts', 'inboxes')
    ORDER BY pg_total_relation_size(s.relid) DESC
  `);

  const chatwoot = cwSizes
    ? {
        connected: true,
        latencyMs: Date.now() - cwStart,
        totalSizeBytes: Number(cwSizes.rows[0]?.db_size ?? 0),
        tables: cwSizes.rows.map((r) => ({
          tableName: r.table_name,
          rowCount: Math.max(0, Number(r.row_count)),
          sizeBytes: Number(r.size_bytes),
        })),
      }
    : {
        connected: false,
        latencyMs: null,
        totalSizeBytes: null,
        tables: [],
      };

  return {
    b2b: {
      connected: true,
      latencyMs: b2bLatencyMs,
      totalSizeBytes: Number(b2bDbSizeRes.rows[0]?.db_size ?? 0),
      tables: b2bTables,
    },
    chatwoot,
    quota,
  };
}
