import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/db.js';
import { authenticate, allowRoles } from '../middlewares/auth.js';

const router = Router();
const campaignSchema = z.object({
  nombre: z.string().min(2).max(150),
  canalId: z.number().int().positive(),
  presupuesto: z.number().nonnegative(),
  moneda: z.enum(['CRC', 'USD']),
  estado: z.enum(['borrador', 'activa', 'pausada', 'cerrada']).default('borrador'),
  fechaInicio: z.string().date().optional(),
  fechaFin: z.string().date().optional()
});

router.use(authenticate);

router.get('/', allowRoles('Administrador', 'Marketing', 'Gerencia'), async (req, res, next) => {
  try {
    const result = await query(
      `SELECT c.*, cm.nombre AS canal FROM campanas c
       JOIN canales_marketing cm ON cm.id = c.canal_id
       WHERE c.empresa_id = $1 ORDER BY c.id DESC`,
      [req.user.empresaId]
    );
    res.json({ ok: true, data: result.rows });
  } catch (error) { next(error); }
});

router.post('/', allowRoles('Administrador', 'Marketing'), async (req, res, next) => {
  try {
    const parsed = campaignSchema.safeParse(req.body);
    if (!parsed.success) return res.status(422).json({ ok: false, code: 'VALIDATION_ERROR', message: 'Datos de campaña inválidos' });
    const c = parsed.data;
    const result = await query(
      `INSERT INTO campanas (empresa_id, canal_id, nombre, presupuesto, moneda, estado, fecha_inicio, fecha_fin)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [req.user.empresaId, c.canalId, c.nombre, c.presupuesto, c.moneda, c.estado, c.fechaInicio || null, c.fechaFin || null]
    );
    res.status(201).json({ ok: true, data: result.rows[0] });
  } catch (error) { next(error); }
});

router.put('/:id', allowRoles('Administrador', 'Marketing'), async (req, res, next) => {
  try {
    const parsed = campaignSchema.partial().safeParse(req.body);
    if (!parsed.success) return res.status(422).json({ ok: false, code: 'VALIDATION_ERROR', message: 'Datos de campaña inválidos' });
    const fields = parsed.data;
    const allowed = { nombre: 'nombre', canalId: 'canal_id', presupuesto: 'presupuesto', moneda: 'moneda', estado: 'estado', fechaInicio: 'fecha_inicio', fechaFin: 'fecha_fin' };
    const entries = Object.entries(fields);
    if (!entries.length) return res.status(422).json({ ok: false, code: 'EMPTY_UPDATE', message: 'No hay cambios' });
    const set = entries.map(([key], index) => `${allowed[key]} = $${index + 1}`).join(', ');
    const values = entries.map(([, value]) => value);
    values.push(req.user.empresaId, req.params.id);
    const result = await query(`UPDATE campanas SET ${set} WHERE empresa_id = $${values.length - 1} AND id = $${values.length} RETURNING *`, values);
    if (!result.rowCount) return res.status(404).json({ ok: false, code: 'NOT_FOUND', message: 'Campaña no encontrada' });
    res.json({ ok: true, data: result.rows[0] });
  } catch (error) { next(error); }
});

router.delete('/:id', allowRoles('Administrador', 'Marketing'), async (req, res, next) => {
  try {
    const result = await query('DELETE FROM campanas WHERE empresa_id = $1 AND id = $2', [req.user.empresaId, req.params.id]);
    if (!result.rowCount) return res.status(404).json({ ok: false, code: 'NOT_FOUND', message: 'Campaña no encontrada' });
    res.status(204).send();
  } catch (error) { next(error); }
});

export default router;

