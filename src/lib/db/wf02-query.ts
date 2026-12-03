export const WF02_CAMPAIGN = "etapa1_mantenimiento_medanos";

export const WF02_CANDIDATES_CTE = `
WITH candidatos AS (
  SELECT
    e.id AS empresa_id,
    e.nombre,
    COALESCE(NULLIF(TRIM(e.email_compras), ''), NULLIF(TRIM(e.email_principal), '')) AS email_destino,
    CASE
      WHEN e.whatsapp_e164 ~ '^\\+58(412|414|416|422|424|426)[0-9]{7}$'
        OR (e.whatsapp_e164 ~ '^\\+[0-9]{10,15}$' AND e.whatsapp_e164 !~ '^\\+58')
      THEN e.whatsapp_e164
      ELSE NULL
    END AS whatsapp_valido,
    e.rubro,
    e.ciudad,
    e.estado_pipeline,
    COALESCE(MAX(i.paso_secuencia) FILTER (WHERE i.canal = 'email' AND i.estado <> 'fallido'), 0) + 1 AS paso_siguiente,
    MAX(i.proximo_seguimiento_at) FILTER (WHERE i.canal = 'email' AND i.estado <> 'fallido') AS ultimo_seguimiento_at,
    BOOL_OR(i.estado = 'respondido') AS ya_respondio,
    BOOL_OR(i.canal = 'whatsapp' AND i.direccion = 'saliente') AS ya_tuvo_whatsapp
  FROM empresas e
  LEFT JOIN interacciones_outreach i
    ON i.empresa_id = e.id
   AND i.campana = 'etapa1_mantenimiento_medanos'
   AND i.direccion = 'saliente'
  WHERE e.rol IN ('cliente_objetivo', 'ambos')
    AND e.verificado = TRUE
    AND e.estado_pipeline IN ('enriquecido', 'contactado')
  GROUP BY e.id
)
`;

export const WF02_ELIGIBLE_WHERE = `
COALESCE(ya_respondio, FALSE) = FALSE
AND (
  (email_destino IS NOT NULL AND (
    paso_siguiente = 1
    OR (paso_siguiente IN (2, 3) AND ultimo_seguimiento_at IS NOT NULL AND ultimo_seguimiento_at <= NOW())
  ))
  OR
  (email_destino IS NULL AND whatsapp_valido IS NOT NULL AND COALESCE(ya_tuvo_whatsapp, FALSE) = FALSE)
)
`;

export const WF02_ORDER_BY = `
CASE WHEN email_destino IS NOT NULL THEN 0 ELSE 1 END ASC,
paso_siguiente DESC,
nombre ASC
`;
