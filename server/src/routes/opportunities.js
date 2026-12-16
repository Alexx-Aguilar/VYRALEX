import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/db.js';
import { authenticate, allowRoles } from '../middlewares/auth.js';

const router = Router();
const opportunitySchema = z.object({
  prospectoId: z.number().int().positive().optional(),
  clienteId: z.number().int().positive().optional(),
  etapaId: z.number().int().positive(),
  montoEstimado: z.number().nonnegative().default(0),
  proximoSeguimiento: z.string().date().optional()
}).refine((data) => data.prospectoId || data.clienteId, { message: 'Debe proporcionar prospecto o cliente' });

router.use(authenticate);

router.get('/', allowRoles('Administrador', 'Marketing', 'Ventas', 'Gerencia'), async (req, res, next) => {
  try {
    const result = await query('SELECT o.*, e.nombre AS etapa FROM oportunidades o JOIN etapas_comerciales e ON e.id = o.etapa_id WHERE o.empresa_id = $1 ORDER BY o.id DESC', [req.user.empresaId]);
    res.json({ ok: true, data: result.rows });
  } catch (error) { next(error); }
});

router.post('/', allowRoles('Administrador', 'Ventas'), async (req, res, next) => {
  try {
    const parsed = opportunitySchema.safeParse(req.body);
    if (!parsed.success) return res.status(422).json({ ok: false, code: 'VALIDATION_ERROR', message: 'Datos de oportunidad inválidos' });
    const o = parsed.data;
    const result = await query(`INSERT INTO oportunidades
      (empresa_id, prospecto_id, cliente_id, etapa_id, responsable_id, monto_estimado, proximo_seguimiento)
      SELECT $1, p.id, c.id, e.id, $5, $6, $7
      FROM etapas_comerciales e
      LEFT JOIN prospectos p ON p.id = $2 AND p.empresa_id = $1
      LEFT JOIN clientes c ON c.id = $3 AND c.empresa_id = $1
      WHERE e.id = $4 AND ($2::int IS NULL OR p.id IS NOT NULL)
        AND ($3::int IS NULL OR c.id IS NOT NULL) RETURNING *`,
    [req.user.empresaId, o.prospectoId || null, o.clienteId || null, o.etapaId,
      req.user.sub, o.montoEstimado, o.proximoSeguimiento || null]);
    if (!result.rowCount) return res.status(422).json({ ok: false, code: 'INVALID_RELATION', message: 'Prospecto, cliente o etapa no válidos para esta empresa' });
    res.status(201).json({ ok: true, data: result.rows[0] });
  } catch (error) { next(error); }
});

router.patch('/:id/etapa', allowRoles('Administrador', 'Ventas'), async (req, res, next) => {
  try {
    const parsed = z.object({ etapaId: z.number().int().positive() }).safeParse(req.body);
    if (!parsed.success) return res.status(422).json({ ok: false, code: 'VALIDATION_ERROR', message: 'Etapa inválida' });
    const result = await query(`UPDATE oportunidades o SET etapa_id = e.id
      FROM etapas_comerciales e
      WHERE o.id = $2 AND o.empresa_id = $3 AND e.id = $1 RETURNING o.*`,
    [parsed.data.etapaId, req.params.id, req.user.empresaId]);
    if (!result.rowCount) {
      const opportunity = await query('SELECT id FROM oportunidades WHERE id = $1 AND empresa_id = $2',
        [req.params.id, req.user.empresaId]);
      if (!opportunity.rowCount) return res.status(404).json({ ok: false, code: 'NOT_FOUND', message: 'Oportunidad no encontrada' });
      return res.status(422).json({ ok: false, code: 'INVALID_STAGE', message: 'Etapa comercial no válida' });
    }
    res.json({ ok: true, data: result.rows[0] });
  } catch (error) { next(error); }
});

export default router;

