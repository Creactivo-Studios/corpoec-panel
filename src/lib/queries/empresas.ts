import { z } from "zod";
import { queryB2b } from "@/lib/db/b2b";
import { WF02_CANDIDATES_CTE, WF02_ELIGIBLE_WHERE } from "@/lib/db/wf02-query";
import { escapeCsvCell } from "@/lib/utils";
import {
  PIPELINE_STATES,
  ROLES_EMPRESA,
  type ContactoCreateSchema,
} from "@/lib/validation/schemas";

export interface EmpresaRow {
  id: string;
  nombre: string;
  rif_tax_id: string | null;
  rol: string;
  rubro: string;
  subrubro: string | null;
  ciudad: string | null;
  estado_region: string | null;
  direccion: string | null;
  sitio_web: string | null;
  telefono_principal: string | null;
  whatsapp_e164: string | null;
  email_principal: string | null;
  email_compras: string | null;
  fuente_scrap: string;
  verificado: boolean;
  estado_pipeline: string;
  potencial_flota: boolean;
  notas: string | null;
  created_at: string;
  updated_at: string;
}

export interface ContactoRow {
  id: string;
  empresa_id: string;
  nombre: string | null;
  cargo: string | null;
  email: string | null;
  whatsapp_e164: string | null;
  es_principal: boolean;
  created_at: string;
}

export interface InteraccionRow {
  id: string;
  empresa_id: string;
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

export interface EmpresaDetail {
  empresa: EmpresaRow;
  contactos: ContactoRow[];
  interacciones: InteraccionRow[];
  hasActiveFollowup: boolean;
  canReactivateFollowup: boolean;
}

export interface EmpresaFilters {
  q?: string;
  rol?: string;
  estado?: string;
  rubro?: string;
  ciudad?: string;
  canal?: string;
  page?: number;
}

export interface PaginatedEmpresas {
  items: EmpresaRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface QueryableClient {
  query: (
    sql: string,
    params: unknown[]
  ) => Promise<{ rows: Array<Record<string, unknown>> }>;
}

const VALID_ROLES = new Set<string>(ROLES_EMPRESA);
const VALID_STATES = new Set<string>(PIPELINE_STATES);
const VALID_WHATSAPP_SQL = `(e.whatsapp_e164 ~ '^\\+58(412|414|416|422|424|426)[0-9]{7}$' OR (e.whatsapp_e164 ~ '^\\+[0-9]{10,15}$' AND e.whatsapp_e164 !~ '^\\+58'))`;
const HAS_EMAIL_SQL = `COALESCE(NULLIF(TRIM(e.email_compras), ''), NULLIF(TRIM(e.email_principal), '')) IS NOT NULL`;

export function buildEmpresasWhere(filters: EmpresaFilters): {
  whereSql: string;
  params: unknown[];
  useWf02Cte: boolean;
} {
  const clauses: string[] = [];
  const params: unknown[] = [];
  let useWf02Cte = false;

  const pushParam = (value: unknown): string => {
    params.push(value);
    return `$${params.length}`;
  };

  if (filters.q && filters.q.trim().length > 0) {
    const p = pushParam(`%${filters.q.trim()}%`);
    clauses.push(
      `(e.nombre ILIKE ${p} OR e.rubro ILIKE ${p} OR COALESCE(e.ciudad, '') ILIKE ${p} OR COALESCE(e.email_compras, '') ILIKE ${p} OR COALESCE(e.email_principal, '') ILIKE ${p} OR COALESCE(e.rif_tax_id, '') ILIKE ${p})`
    );
  }

  if (filters.rol && VALID_ROLES.has(filters.rol)) {
    const p = pushParam(filters.rol);
    clauses.push(`e.rol = ${p}`);
  }

  if (filters.estado && VALID_STATES.has(filters.estado)) {
    const p = pushParam(filters.estado);
    clauses.push(`e.estado_pipeline = ${p}`);
  }

  if (filters.rubro && filters.rubro.trim().length > 0) {
    const p = pushParam(`%${filters.rubro.trim()}%`);
    clauses.push(`e.rubro ILIKE ${p}`);
  }

  if (filters.ciudad && filters.ciudad.trim().length > 0) {
    const p = pushParam(`%${filters.ciudad.trim()}%`);
    clauses.push(`COALESCE(e.ciudad, '') ILIKE ${p}`);
  }

  switch (filters.canal) {
    case "con_correo":
      clauses.push(HAS_EMAIL_SQL);
      break;
    case "con_whatsapp":
      clauses.push(VALID_WHATSAPP_SQL);
      break;
    case "sin_canal":
      clauses.push(`NOT (${HAS_EMAIL_SQL}) AND NOT ${VALID_WHATSAPP_SQL}`);
      break;
    case "listos_wf02":
      useWf02Cte = true;
      clauses.push(
        `e.id IN (SELECT empresa_id FROM candidatos WHERE ${WF02_ELIGIBLE_WHERE})`
      );
      break;
    default:
      break;
  }

  return {
    whereSql: clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "",
    params,
    useWf02Cte,
  };
}

const EMPRESA_COLUMNS = `
  e.id, e.nombre, e.rif_tax_id, e.rol, e.rubro, e.subrubro, e.ciudad,
  e.estado_region, e.direccion, e.sitio_web, e.telefono_principal,
  e.whatsapp_e164, e.email_principal, e.email_compras, e.fuente_scrap,
  e.verificado, e.estado_pipeline, e.potencial_flota, e.notas,
  e.created_at::text AS created_at, e.updated_at::text AS updated_at
`;

export async function listEmpresas(
  filters: EmpresaFilters
): Promise<PaginatedEmpresas> {
  const pageSize = 25;
  const page = Math.max(1, Number(filters.page ?? 1) || 1);
  const offset = (page - 1) * pageSize;

  const { whereSql, params, useWf02Cte } = buildEmpresasWhere(filters);
  const ctePrefix = useWf02Cte ? WF02_CANDIDATES_CTE : "";

  const [countRes, rowsRes] = await Promise.all([
    queryB2b<{ total: string }>(
      `${ctePrefix} SELECT COUNT(*)::text AS total FROM empresas e ${whereSql}`,
      params
    ),
    queryB2b<EmpresaRow>(
      `${ctePrefix}
       SELECT ${EMPRESA_COLUMNS}
       FROM empresas e
       ${whereSql}
       ORDER BY e.updated_at DESC, e.nombre ASC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, pageSize, offset]
    ),
  ]);

  const total = Number(countRes.rows[0]?.total ?? 0);
  return {
    items: rowsRes.rows,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function exportEmpresasRows(
  filters: EmpresaFilters
): Promise<EmpresaRow[]> {
  const { whereSql, params, useWf02Cte } = buildEmpresasWhere(filters);
  const ctePrefix = useWf02Cte ? WF02_CANDIDATES_CTE : "";
  const result = await queryB2b<EmpresaRow>(
    `${ctePrefix}
     SELECT ${EMPRESA_COLUMNS}
     FROM empresas e
     ${whereSql}
     ORDER BY e.nombre ASC
     LIMIT 5000`,
    params
  );
  return result.rows;
}

export function formatEmpresasCsv(rows: EmpresaRow[]): string {
  const headers = [
    "Nombre",
    "RIF",
    "Rol",
    "Rubro",
    "Subrubro",
    "Ciudad",
    "Estado",
    "Email Compras",
    "Email Principal",
    "WhatsApp",
    "Teléfono",
    "Sitio Web",
    "Estado Pipeline",
    "Verificado",
    "Potencial Flota",
    "Fuente",
    "Notas",
  ];

  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((r) =>
      [
        r.nombre,
        r.rif_tax_id,
        r.rol,
        r.rubro,
        r.subrubro,
        r.ciudad,
        r.estado_region,
        r.email_compras,
        r.email_principal,
        r.whatsapp_e164,
        r.telefono_principal,
        r.sitio_web,
        r.estado_pipeline,
        r.verificado ? "Sí" : "No",
        r.potencial_flota ? "Sí" : "No",
        r.fuente_scrap,
        r.notas,
      ]
        .map(escapeCsvCell)
        .join(",")
    ),
  ];

  return `\uFEFF${lines.join("\r\n")}`;
}

export async function getEmpresaDetail(
  id: string
): Promise<EmpresaDetail | null> {
  if (!z.string().uuid().safeParse(id).success) {
    return null;
  }

  const [empresaRes, contactosRes, interaccionesRes] = await Promise.all([
    queryB2b<EmpresaRow>(
      `SELECT ${EMPRESA_COLUMNS} FROM empresas e WHERE e.id = $1 LIMIT 1`,
      [id]
    ),
    queryB2b<ContactoRow>(
      `SELECT id, empresa_id, nombre, cargo, email, whatsapp_e164, es_principal, created_at::text AS created_at
       FROM contactos
       WHERE empresa_id = $1
       ORDER BY es_principal DESC, created_at ASC`,
      [id]
    ),
    queryB2b<InteraccionRow>(
      `SELECT id, empresa_id, canal, direccion, campana, paso_secuencia, asunto,
              resumen_contenido, estado, proximo_seguimiento_at::text AS proximo_seguimiento_at,
              created_at::text AS created_at
       FROM interacciones_outreach
       WHERE empresa_id = $1
       ORDER BY created_at DESC
       LIMIT 30`,
      [id]
    ),
  ]);

  const empresa = empresaRes.rows[0];
  if (!empresa) return null;

  const interacciones = interaccionesRes.rows;
  const hasActiveFollowup = interacciones.some(
    (item) => item.proximo_seguimiento_at !== null
  );
  const hasReply = interacciones.some(
    (item) => item.direccion === "entrante" || item.estado === "respondido"
  );
  const hasEligibleEmail = interacciones.some(
    (item) =>
      item.canal === "email" &&
      item.direccion === "saliente" &&
      item.estado !== "fallido" &&
      (item.paso_secuencia === 1 || item.paso_secuencia === 2)
  );

  return {
    empresa,
    contactos: contactosRes.rows,
    interacciones,
    hasActiveFollowup,
    canReactivateFollowup: !hasActiveFollowup && !hasReply && hasEligibleEmail,
  };
}

export async function insertContactoInTx(
  client: QueryableClient,
  data: z.infer<typeof ContactoCreateSchema>
): Promise<string> {
  if (data.es_principal) {
    await client.query(
      "UPDATE contactos SET es_principal = FALSE WHERE empresa_id = $1",
      [data.empresa_id]
    );
  }
  const inserted = await client.query(
    `INSERT INTO contactos (empresa_id, nombre, cargo, email, whatsapp_e164, es_principal)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [
      data.empresa_id,
      data.nombre,
      data.cargo ?? null,
      data.email ?? null,
      data.whatsapp_e164 ?? null,
      data.es_principal,
    ]
  );
  return String(inserted.rows[0]?.id ?? "");
}
