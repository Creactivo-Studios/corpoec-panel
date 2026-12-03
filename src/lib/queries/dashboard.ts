import { queryB2b } from "@/lib/db/b2b";
import { queryChatwoot } from "@/lib/db/chatwoot";
import { WF02_CANDIDATES_CTE, WF02_ELIGIBLE_WHERE } from "@/lib/db/wf02-query";

export interface PipelineCount {
  estado_pipeline: string;
  total: number;
}

export interface RecentReply {
  id: string;
  empresa_id: string;
  empresa_nombre: string;
  canal: string;
  asunto: string | null;
  resumen_contenido: string | null;
  created_at: string;
}

export interface DashboardSummary {
  totalEmpresas: number;
  clientesObjetivo: number;
  proveedoresSubcontrato: number;
  pipeline: PipelineCount[];
  emailsEnviados: number;
  emailsFallidos: number;
  whatsappEnviados: number;
  whatsappFallidos: number;
  contactedCompanies: number;
  repliedCompanies: number;
  responseRate: number;
  listosWf02Total: number;
  listosWf02Correo: number;
  listosWf02SoloWa: number;
  licitacionesAbiertas: number;
  quotaUsed: number;
  quotaLimit: number;
  quotaMonth: string;
  recentReplies: RecentReply[];
}

export interface ChatwootInboxMetric {
  id: number;
  name: string;
  channel_type: string;
  open_count: number;
  pending_count: number;
  unassigned_count: number;
}

export interface ChatwootRecentMessage {
  id: number;
  conversation_display_id: number;
  inbox_name: string;
  sender_name: string;
  content: string;
  created_at: string;
}

export interface ChatwootSummary {
  connected: boolean;
  accountId: number;
  inboxes: ChatwootInboxMetric[];
  recentMessages: ChatwootRecentMessage[];
}

export function computeResponseRate(
  repliedCompanies: number,
  contactedCompanies: number
): number {
  if (contactedCompanies <= 0) return 0;
  const raw = Math.min(100, (repliedCompanies / contactedCompanies) * 100);
  return Math.round(raw * 10) / 10;
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const [countsRes, pipelineRes, outreachRes, wf02Res, quotaRes, repliesRes] =
    await Promise.all([
      queryB2b<{
        total_empresas: string;
        clientes_objetivo: string;
        proveedores_subcontrato: string;
        licitaciones_abiertas: string;
      }>(`
        SELECT
          (SELECT COUNT(*) FROM empresas) AS total_empresas,
          (SELECT COUNT(*) FROM empresas WHERE rol IN ('cliente_objetivo', 'ambos')) AS clientes_objetivo,
          (SELECT COUNT(*) FROM empresas WHERE rol IN ('proveedor_subcontrato', 'ambos')) AS proveedores_subcontrato,
          (SELECT COUNT(*) FROM licitaciones WHERE estado NOT IN ('adjudicada', 'perdida')) AS licitaciones_abiertas
      `),
      queryB2b<{ estado_pipeline: string; total: string }>(`
        SELECT estado_pipeline, COUNT(*)::text AS total
        FROM empresas
        GROUP BY estado_pipeline
      `),
      queryB2b<{
        emails_enviados: string;
        emails_fallidos: string;
        wa_enviados: string;
        wa_fallidos: string;
        contacted_companies: string;
        replied_companies: string;
      }>(`
        SELECT
          COUNT(*) FILTER (WHERE canal = 'email' AND direccion = 'saliente' AND estado <> 'fallido') AS emails_enviados,
          COUNT(*) FILTER (WHERE canal = 'email' AND direccion = 'saliente' AND estado = 'fallido') AS emails_fallidos,
          COUNT(*) FILTER (WHERE canal = 'whatsapp' AND direccion = 'saliente' AND estado <> 'fallido') AS wa_enviados,
          COUNT(*) FILTER (WHERE canal = 'whatsapp' AND direccion = 'saliente' AND estado = 'fallido') AS wa_fallidos,
          COUNT(DISTINCT empresa_id) FILTER (WHERE direccion = 'saliente' AND estado <> 'fallido') AS contacted_companies,
          COUNT(DISTINCT empresa_id) FILTER (WHERE direccion = 'entrante' OR estado = 'respondido') AS replied_companies
        FROM interacciones_outreach
      `),
      queryB2b<{ total: string; con_correo: string; solo_wa: string }>(`
        ${WF02_CANDIDATES_CTE}
        SELECT
          COUNT(*) FILTER (WHERE ${WF02_ELIGIBLE_WHERE}) AS total,
          COUNT(*) FILTER (WHERE ${WF02_ELIGIBLE_WHERE} AND email_destino IS NOT NULL) AS con_correo,
          COUNT(*) FILTER (WHERE ${WF02_ELIGIBLE_WHERE} AND email_destino IS NULL) AS solo_wa
        FROM candidatos
      `),
      queryB2b<{ month_key: string; requests_used: number; monthly_limit: number }>(`
        SELECT month_key, requests_used, monthly_limit
        FROM api_quota_usage
        WHERE service = 'google_places_text_search'
          AND month_key = TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM')
        LIMIT 1
      `).catch(() => ({ rows: [] })),
      queryB2b<RecentReply>(`
        SELECT
          i.id,
          i.empresa_id,
          e.nombre AS empresa_nombre,
          i.canal,
          i.asunto,
          i.resumen_contenido,
          i.created_at
        FROM interacciones_outreach i
        INNER JOIN empresas e ON e.id = i.empresa_id
        WHERE i.direccion = 'entrante' OR i.estado = 'respondido'
        ORDER BY i.created_at DESC
        LIMIT 6
      `),
    ]);

  const counts = countsRes.rows[0];
  const outreach = outreachRes.rows[0];
  const wf02 = wf02Res.rows[0];
  const quota = quotaRes.rows[0];

  const contactedCompanies = Number(outreach?.contacted_companies ?? 0);
  const repliedCompanies = Number(outreach?.replied_companies ?? 0);
  const currentMonth = new Date().toISOString().slice(0, 7);

  return {
    totalEmpresas: Number(counts?.total_empresas ?? 0),
    clientesObjetivo: Number(counts?.clientes_objetivo ?? 0),
    proveedoresSubcontrato: Number(counts?.proveedores_subcontrato ?? 0),
    licitacionesAbiertas: Number(counts?.licitaciones_abiertas ?? 0),
    pipeline: pipelineRes.rows.map((r) => ({
      estado_pipeline: r.estado_pipeline,
      total: Number(r.total),
    })),
    emailsEnviados: Number(outreach?.emails_enviados ?? 0),
    emailsFallidos: Number(outreach?.emails_fallidos ?? 0),
    whatsappEnviados: Number(outreach?.wa_enviados ?? 0),
    whatsappFallidos: Number(outreach?.wa_fallidos ?? 0),
    contactedCompanies,
    repliedCompanies,
    responseRate: computeResponseRate(repliedCompanies, contactedCompanies),
    listosWf02Total: Number(wf02?.total ?? 0),
    listosWf02Correo: Number(wf02?.con_correo ?? 0),
    listosWf02SoloWa: Number(wf02?.solo_wa ?? 0),
    quotaUsed: quota?.requests_used ?? 0,
    quotaLimit: quota?.monthly_limit ?? 950,
    quotaMonth: quota?.month_key ?? currentMonth,
    recentReplies: repliesRes.rows,
  };
}

export async function getChatwootSummary(): Promise<ChatwootSummary> {
  const accountId = Number(process.env.CHATWOOT_ACCOUNT_ID ?? "1") || 1;
  const inboxesRes = await queryChatwoot<{
    id: number;
    name: string;
    channel_type: string;
    open_count: string;
    pending_count: string;
    unassigned_count: string;
  }>(
    `
    SELECT
      i.id,
      i.name,
      i.channel_type,
      COUNT(c.id) FILTER (WHERE c.status = 0)::text AS open_count,
      COUNT(c.id) FILTER (WHERE c.status = 2)::text AS pending_count,
      COUNT(c.id) FILTER (WHERE c.status = 0 AND c.assignee_id IS NULL)::text AS unassigned_count
    FROM inboxes i
    LEFT JOIN conversations c
      ON c.inbox_id = i.id AND c.account_id = i.account_id
    WHERE i.account_id = $1
    GROUP BY i.id, i.name, i.channel_type
    ORDER BY i.id ASC
    `,
    [accountId]
  );

  if (!inboxesRes) {
    return { connected: false, accountId, inboxes: [], recentMessages: [] };
  }

  const messagesRes = await queryChatwoot<ChatwootRecentMessage>(
    `
    SELECT
      m.id,
      c.display_id AS conversation_display_id,
      i.name AS inbox_name,
      COALESCE(ct.name, ct.phone_number, ct.email, 'Contacto') AS sender_name,
      COALESCE(LEFT(m.content, 160), '(Adjunto)') AS content,
      m.created_at::text AS created_at
    FROM messages m
    INNER JOIN conversations c ON c.id = m.conversation_id
    INNER JOIN inboxes i ON i.id = c.inbox_id
    LEFT JOIN contacts ct ON ct.id = c.contact_id
    WHERE m.account_id = $1
      AND m.message_type = 0
      AND m.private = FALSE
    ORDER BY m.created_at DESC
    LIMIT 5
    `,
    [accountId]
  );

  return {
    connected: true,
    accountId,
    inboxes: inboxesRes.rows.map((r) => ({
      id: r.id,
      name: r.name,
      channel_type: r.channel_type,
      open_count: Number(r.open_count),
      pending_count: Number(r.pending_count),
      unassigned_count: Number(r.unassigned_count),
    })),
    recentMessages: messagesRes?.rows ?? [],
  };
}
