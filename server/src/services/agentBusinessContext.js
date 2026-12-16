import { query } from '../config/db.js';

// Only aggregated, company-scoped metrics leave this service. No names, contact
// details, free-text comments, campaign copy or individual records are selected.
const metricQueries = {
  marketing: `SELECT
    COUNT(*)::int AS campanas_total,
    COUNT(*) FILTER (WHERE estado = 'activa')::int AS campanas_activas,
    COUNT(*) FILTER (WHERE estado = 'borrador')::int AS campanas_borrador
    FROM campanas WHERE empresa_id = $1`,
  prospects: `SELECT
    COUNT(*)::int AS prospectos_total,
    COUNT(*) FILTER (WHERE estado = 'nuevo')::int AS prospectos_nuevos,
    COUNT(*) FILTER (WHERE estado = 'contactado')::int AS prospectos_contactados
    FROM prospectos WHERE empresa_id = $1`,
  content: `SELECT
    COUNT(*) FILTER (WHERE estado = 'idea')::int AS contenidos_idea,
    COUNT(*) FILTER (WHERE estado = 'borrador')::int AS contenidos_borrador,
    COUNT(*) FILTER (WHERE estado = 'programado')::int AS contenidos_programados
    FROM contenidos WHERE empresa_id = $1`,
  pipeline: `SELECT
    COUNT(*)::int AS oportunidades_total,
    COUNT(*) FILTER (WHERE proximo_seguimiento < CURRENT_DATE AND e.nombre <> 'Ganado')::int AS seguimientos_vencidos,
    COUNT(*) FILTER (WHERE e.nombre = 'Ganado')::int AS oportunidades_ganadas
    FROM oportunidades o JOIN etapas_comerciales e ON e.id = o.etapa_id
    WHERE o.empresa_id = $1`,
  sales: `SELECT COUNT(*)::int AS ventas_confirmadas
    FROM ventas WHERE empresa_id = $1 AND estado = 'confirmada'`,
  customers: `SELECT COUNT(*)::int AS clientes_total
    FROM clientes WHERE empresa_id = $1`,
  consultations: `SELECT
    COUNT(*) FILTER (WHERE estado = 'Abierta')::int AS consultas_abiertas,
    COUNT(*) FILTER (WHERE prioridad = 'Alta' AND estado <> 'Resuelta')::int AS consultas_prioridad_alta
    FROM consultas_clientes WHERE empresa_id = $1`,
  opinions: `SELECT
    COUNT(*)::int AS opiniones_total,
    ROUND(AVG(puntuacion)::numeric, 2) AS puntuacion_media
    FROM opiniones_clientes WHERE empresa_id = $1`,
  privacy: `SELECT
    (SELECT COUNT(*)::int FROM usuarios WHERE empresa_id = $1 AND activo = true) AS usuarios_activos,
    (SELECT COUNT(*)::int FROM consentimientos c JOIN usuarios u ON u.id = c.usuario_id
      WHERE u.empresa_id = $1 AND c.aceptado = true) AS consentimientos_aceptados,
    (SELECT COUNT(*)::int FROM solicitudes_eliminacion_cuenta s JOIN usuarios u ON u.id = s.usuario_id
      WHERE u.empresa_id = $1 AND s.estado = 'pendiente') AS solicitudes_eliminacion_pendientes`
};

const groupsByAgent = {
  'AG-01': ['marketing', 'prospects'],
  'AG-02': ['marketing', 'content'],
  'AG-03': ['content'],
  'AG-04': ['pipeline', 'sales'],
  'AG-05': ['customers', 'consultations'],
  'AG-06': ['marketing', 'prospects', 'sales'],
  'AG-07': ['opinions', 'consultations'],
  'AG-08': ['privacy']
};

export async function getAgentBusinessContext(agentCode, companyId) {
  const groups = groupsByAgent[agentCode];
  if (!groups || !Number.isInteger(companyId) || companyId < 1) throw new Error('Contexto empresarial inválido');
  const results = await Promise.all(groups.map((group) => query(metricQueries[group], [companyId])));
  const metrics = Object.assign({}, ...results.map((result) => result.rows[0]));
  return `Métricas reales agregadas de la empresa (sin datos personales): ${JSON.stringify(metrics)}. ` +
    'No infieras resultados, rentabilidad, tendencias ni causas que estos agregados no permitan demostrar. ' +
    'Si faltan datos para la solicitud, indícalo explícitamente.';
}
