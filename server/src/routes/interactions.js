import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/db.js';
import { authenticate, allowRoles } from '../middlewares/auth.js';

const router = Router();
const idSchema = z.coerce.number().int().positive();
const fields = z.object({
  oportunidadId: z.number().int().positive().nullable().optional(),
  clienteId: z.number().int().positive().nullable().optional(),
  tipo: z.enum(['llamada', 'correo', 'reunion']),
  detalle: z.string().trim().min(5).max(2000)
}).strict();
const oneTarget = (data) => Boolean(data.oportunidadId) !== Boolean(data.clienteId);
const invalid = (res) => res.status(422).json({ ok: false, code: 'VALIDATION_ERROR', message: 'La interacción requiere tipo, detalle y un cliente u oportunidad' });

router.use(authenticate);

router.get('/', allowRoles('Administrador', 'Ventas', 'Gerencia'), async (req, res, next) => {
  try {
    const result = await query(`SELECT i.id, i.oportunidad_id, i.cliente_id, i.tipo, i.detalle,
      i.realizada_en, i.usuario_id, c.nombre AS cliente
      FROM interacciones i LEFT JOIN clientes c ON c.id = i.cliente_id AND c.empresa_id = i.empresa_id
      WHERE i.empresa_id = $1 ORDER BY i.realizada_en DESC, i.id DESC LIMIT 200`, [req.user.empresaId]);
    res.json({ ok: true, data: result.rows });
  } catch (error) { next(error); }
});

router.post('/', allowRoles('Administrador', 'Ventas'), async (req, res, next) => {
  try {
    const parsed = fields.safeParse(req.body);
    if (!parsed.success || !oneTarget(parsed.data)) return invalid(res);
    const item = parsed.data;
    const result = await query(`INSERT INTO interacciones
      (empresa_id, oportunidad_id, cliente_id, usuario_id, tipo, detalle)
      SELECT $1, o.id, c.id, $4, $5, $6 FROM (SELECT 1) seed
      LEFT JOIN oportunidades o ON o.id = $2 AND o.empresa_id = $1
      LEFT JOIN clientes c ON c.id = $3 AND c.empresa_id = $1
      WHERE ($2::int IS NULL OR o.id IS NOT NULL) AND ($3::int IS NULL OR c.id IS NOT NULL)
      RETURNING *`, [req.user.empresaId, item.oportunidadId ?? null,
      item.clienteId ?? null, req.user.sub, item.tipo, item.detalle]);
    if (!result.rowCount) return res.status(404).json({ ok: false, code: 'TARGET_NOT_FOUND', message: 'Cliente u oportunidad no encontrado en tu empresa' });
    res.status(201).json({ ok: true, data: result.rows[0] });
  } catch (error) { next(error); }
});

router.put('/:id', allowRoles('Administrador', 'Ventas'), async (req, res, next) => {
  try {
    const id = idSchema.safeParse(req.params.id);
    const parsed = fields.safeParse(req.body);
    if (!id.success || !parsed.success || !oneTarget(parsed.data)) return invalid(res);
    const item = parsed.data;
    const result = await query(`UPDATE interacciones SET oportunidad_id = $1, cliente_id = $2,
      tipo = $3, detalle = $4, actualizada_en = now()
      WHERE id = $5 AND empresa_id = $6
      AND ($1::int IS NULL OR EXISTS (SELECT 1 FROM oportunidades o WHERE o.id = $1 AND o.empresa_id = interacciones.empresa_id))
      AND ($2::int IS NULL OR EXISTS (SELECT 1 FROM clientes c WHERE c.id = $2 AND c.empresa_id = interacciones.empresa_id))
      RETURNING *`, [item.oportunidadId ?? null, item.clienteId ?? null, item.tipo,
      item.detalle, id.data, req.user.empresaId]);
    if (!result.rowCount) return res.status(404).json({ ok: false, code: 'NOT_FOUND', message: 'Interacción o vínculo no encontrado en tu empresa' });
    res.json({ ok: true, data: result.rows[0] });
  } catch (error) { next(error); }
});

router.delete('/:id', allowRoles('Administrador', 'Ventas'), async (req, res, next) => {
  try {
    const id = idSchema.safeParse(req.params.id);
    if (!id.success) return invalid(res);
    const result = await query('DELETE FROM interacciones WHERE id = $1 AND empresa_id = $2', [id.data, req.user.empresaId]);
    if (!result.rowCount) return res.status(404).json({ ok: false, code: 'NOT_FOUND', message: 'Interacción no encontrada' });
    res.status(204).send();
  } catch (error) { next(error); }
});

export default router;
