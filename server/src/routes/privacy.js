import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../middlewares/auth.js';
import { query } from '../config/db.js';

const router = Router();
const consentSchema = z.object({
  tipo: z.enum(['privacidad', 'terminos', 'marketing']),
  aceptado: z.boolean(),
  version: z.string().trim().min(1).max(20)
});
const deletionSchema = z.object({ motivo: z.string().trim().max(500).optional() });

router.use(authenticate);

router.post('/consentimientos', async (req, res, next) => {
  try {
    const parsed = consentSchema.safeParse(req.body);
    if (!parsed.success) return res.status(422).json({ ok: false, code: 'VALIDATION_ERROR', message: 'Consentimiento inválido' });
    const { tipo, aceptado, version } = parsed.data;
    const result = await query(`INSERT INTO consentimientos (usuario_id, tipo, aceptado, version)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (usuario_id, tipo, version) DO UPDATE SET aceptado = EXCLUDED.aceptado, aceptado_en = now()
      RETURNING id, tipo, aceptado, version, aceptado_en`, [req.user.sub, tipo, aceptado, version]);
    await query('INSERT INTO auditoria_privacidad (usuario_id, accion, entidad, entidad_id, detalles) VALUES ($1, $2, $3, $4, $5::jsonb)', [req.user.sub, 'consentimiento_actualizado', 'consentimiento', result.rows[0].id, JSON.stringify({ tipo, version, aceptado })]);
    res.status(201).json({ ok: true, data: result.rows[0] });
  } catch (error) { next(error); }
});

router.get('/consentimientos', async (req, res, next) => {
  try {
    const result = await query('SELECT id, tipo, aceptado, version, aceptado_en FROM consentimientos WHERE usuario_id = $1 ORDER BY aceptado_en DESC', [req.user.sub]);
    res.json({ ok: true, data: result.rows });
  } catch (error) { next(error); }
});

router.post('/solicitud-eliminacion', async (req, res, next) => {
  try {
    const parsed = deletionSchema.safeParse(req.body);
    if (!parsed.success) return res.status(422).json({ ok: false, code: 'VALIDATION_ERROR', message: 'Solicitud inválida' });
    const result = await query(`INSERT INTO solicitudes_eliminacion_cuenta (usuario_id, motivo)
      VALUES ($1, $2) RETURNING id, estado, solicitada_en`, [req.user.sub, parsed.data.motivo || null]);
    await query('INSERT INTO auditoria_privacidad (usuario_id, accion, entidad, entidad_id, detalles) VALUES ($1, $2, $3, $4, $5::jsonb)', [req.user.sub, 'solicitud_eliminacion', 'usuario', req.user.sub, JSON.stringify({ solicitudId: result.rows[0].id })]);
    res.status(202).json({ ok: true, data: result.rows[0], message: 'Solicitud registrada para confirmación y procesamiento controlado' });
  } catch (error) { next(error); }
});

export default router;
