import { Router } from 'express';
import { authenticate } from '../middlewares/auth.js';
import { query } from '../config/db.js';
import { z } from 'zod';
import { runAgentProvider, AiProviderConfigurationError } from '../services/aiProvider.js';
import { getAgentBusinessContext } from '../services/agentBusinessContext.js';

const router = Router();

const reviewSchema = z.object({
  estado: z.enum(['aprobada', 'editada', 'descartada']),
  salidaJson: z.record(z.string(), z.unknown()).optional()
});

const agents = [
  { code: 'AG-01', name: 'Marketing Strategist', roles: ['Marketing'], shape: 'Octaedro facetado', material: 'Cristal violeta', description: 'Propone estrategias de marketing según objetivos, presupuesto y canal.' },
  { code: 'AG-02', name: 'Content Creator', roles: ['Marketing'], shape: 'Dos anillos entrelazados', material: 'Metal líquido plata', description: 'Genera borradores de texto y variantes para contenido.' },
  { code: 'AG-03', name: 'Content Planner', roles: ['Marketing'], shape: 'Prisma triangular', material: 'Cristal cian translúcido', description: 'Propone un calendario editorial según fechas y frecuencia.' },
  { code: 'AG-04', name: 'Sales Assistant', roles: ['Ventas'], shape: 'Espiral ascendente', material: 'Metal violeta pulido', description: 'Analiza oportunidades y sugiere acciones de seguimiento.' },
  { code: 'AG-05', name: 'Customer Assistant', roles: ['Ventas', 'Administrador'], shape: 'Celda hexagonal isométrica', material: 'Vidrio esmerilado', description: 'Clasifica consultas y prepara borradores de respuesta.' },
  { code: 'AG-06', name: 'Campaign Analyst', roles: ['Marketing', 'Gerencia'], shape: 'Estrella de ocho rayos', material: 'Filamentos de luz cian', description: 'Detecta hallazgos y recomendaciones desde métricas.' },
  { code: 'AG-07', name: 'Reputation Analyst', roles: ['Ventas', 'Gerencia'], shape: 'Constelación de nodos', material: 'Partículas plata', description: 'Identifica tendencias, temas y oportunidades de mejora.' },
  { code: 'AG-08', name: 'Privacy & Compliance', roles: ['Administrador'], shape: 'Escudo de cristal', material: 'Cristal oscuro con borde cian', description: 'Señala riesgos y preguntas abiertas sobre privacidad.' }
];

router.use(authenticate);

router.get('/', (req, res) => {
  const visible = agents.filter((agent) => agent.roles.includes(req.user.role));
  res.json({ ok: true, data: visible });
});

router.get('/ejecuciones', async (req, res, next) => {
  try {
    const result = await query(`SELECT e.id, e.agente_codigo, e.usuario_id, e.entrada_resumida,
      e.salida_json, e.estado, e.duracion_ms, e.tokens, e.error_mensaje, e.creado_en, e.revisado_en
      FROM ejecuciones_agentes_ia e JOIN usuarios u ON u.id = e.usuario_id
      WHERE u.empresa_id = $1 AND (e.usuario_id = $2 OR $3 IN ('Administrador', 'Gerencia'))
      ORDER BY e.creado_en DESC, e.id DESC LIMIT 100`,
    [req.user.empresaId, req.user.sub, req.user.role]);
    res.json({ ok: true, data: result.rows });
  } catch (error) { next(error); }
});

router.post('/:code/ejecutar', async (req, res, next) => {
  const agent = agents.find((item) => item.code.toLowerCase() === req.params.code.toLowerCase());
  if (!agent) return res.status(404).json({ ok: false, code: 'AGENT_NOT_FOUND', message: 'Agente no encontrado' });
  if (!agent.roles.includes(req.user.role)) return res.status(403).json({ ok: false, code: 'FORBIDDEN', message: 'El rol no tiene acceso a este agente' });
  const parsed = z.object({
    input: z.string().trim().min(10).max(4000),
    includeBusinessContext: z.boolean().optional().default(false)
  }).strict().safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ ok: false, code: 'VALIDATION_ERROR', message: 'Describe un contexto de al menos 10 caracteres' });
  try {
    const started = Date.now();
    const businessContext = parsed.data.includeBusinessContext
      ? await getAgentBusinessContext(agent.code, req.user.empresaId) : null;
    const providerInput = businessContext
      ? `${parsed.data.input}\n\n${businessContext}` : parsed.data.input;
    let providerResult;
    try {
      providerResult = await runAgentProvider({ agent, input: providerInput, user: req.user });
    } catch (error) {
      const failure = error instanceof AiProviderConfigurationError
        ? 'Proveedor de IA no configurado'
        : ['AbortError', 'TimeoutError'].includes(error?.name) ? 'Tiempo de espera agotado' : 'Error del proveedor de IA';
      await query(`INSERT INTO ejecuciones_agentes_ia
        (agente_codigo, usuario_id, entrada_resumida, estado, duracion_ms, error_mensaje)
        VALUES ($1, $2, 'Solicitud fallida; contenido no almacenado', 'error', $3, $4)
        RETURNING id`, [agent.code, req.user.sub, Date.now() - started, failure]);
      if (error instanceof AiProviderConfigurationError) {
        return res.status(503).json({ ok: false, code: error.code, message: error.message });
      }
      return next(new Error(failure));
    }
    const result = await query('INSERT INTO ejecuciones_agentes_ia (agente_codigo, usuario_id, entrada_resumida, salida_json, estado, duracion_ms, tokens) VALUES ($1,$2,$3,$4::jsonb,$5,$6,$7) RETURNING id, agente_codigo, entrada_resumida, salida_json, estado, duracion_ms, tokens, creado_en', [agent.code, req.user.sub, parsed.data.input, JSON.stringify({ ...providerResult.output, provider: providerResult.provider, model: providerResult.model, businessContextUsed: Boolean(businessContext) }), 'borrador', Date.now() - started, providerResult.tokens]);
    res.status(201).json({ ok: true, data: result.rows[0] });
  } catch (error) {
    if (error instanceof AiProviderConfigurationError) return res.status(503).json({ ok: false, code: error.code, message: error.message });
    next(error);
  }
});

router.patch('/ejecuciones/:id', async (req, res, next) => {
  try {
    const id = z.coerce.number().int().positive().safeParse(req.params.id);
    const parsed = reviewSchema.safeParse(req.body);
    if (!id.success || !parsed.success) return res.status(422).json({ ok: false, code: 'VALIDATION_ERROR', message: 'Estado o ID de revisión inválidos' });
    const result = await query(`UPDATE ejecuciones_agentes_ia AS e
      SET estado = $1, salida_json = COALESCE($2::jsonb, e.salida_json), revisado_en = now()
      FROM usuarios AS u WHERE u.id = e.usuario_id AND u.empresa_id = $6
        AND e.id = $3 AND (e.usuario_id = $4 OR $5 = 'Administrador')
      RETURNING e.id, e.agente_codigo, e.estado, e.salida_json, e.revisado_en`,
    [parsed.data.estado, parsed.data.salidaJson ? JSON.stringify(parsed.data.salidaJson) : null,
      id.data, req.user.sub, req.user.role, req.user.empresaId]);
    if (!result.rowCount) return res.status(404).json({ ok: false, code: 'NOT_FOUND', message: 'Ejecución no encontrada o sin permiso' });
    res.json({ ok: true, data: result.rows[0] });
  } catch (error) { next(error); }
});

router.get('/:code', (req, res) => {
  const agent = agents.find((item) => item.code.toLowerCase() === req.params.code.toLowerCase());
  if (!agent) return res.status(404).json({ ok: false, code: 'AGENT_NOT_FOUND', message: 'Agente no encontrado' });
  if (!agent.roles.includes(req.user.role)) return res.status(403).json({ ok: false, code: 'FORBIDDEN', message: 'El rol no tiene acceso a este agente' });
  res.json({ ok: true, data: agent });
});

export { agents };
export default router;
