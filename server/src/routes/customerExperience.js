import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/db.js';
import { authenticate, allowRoles } from '../middlewares/auth.js';

const router = Router();
const consultationSchema = z.object({
  clienteId: z.number().int().positive(),
  asunto: z.string().trim().min(5).max(240),
  prioridad: z.enum(['Alta', 'Media', 'Baja'])
}).strict();
const opinionSchema = z.object({
  clienteId: z.number().int().positive(),
  puntuacion: z.number().int().min(1).max(5),
  comentario: z.string().trim().min(5).max(2000)
}).strict();

router.use(authenticate);

router.get('/consultas', allowRoles('Administrador', 'Ventas', 'Gerencia'), async (req, res, next) => {
  try {
    const result = await query(`SELECT q.id, q.cliente_id, c.nombre AS cliente, q.asunto,
      q.prioridad, q.estado, q.creado_en, q.actualizado_en
      FROM consultas_clientes q JOIN clientes c ON c.id = q.cliente_id AND c.empresa_id = q.empresa_id
      WHERE q.empresa_id = $1 ORDER BY q.creado_en DESC, q.id DESC LIMIT 100`, [req.user.empresaId]);
    res.json({ ok: true, data: result.rows });
  } catch (error) { next(error); }
});

router.post('/consultas', allowRoles('Administrador', 'Ventas'), async (req, res, next) => {
  const parsed = consultationSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ ok: false, code: 'VALIDATION_ERROR', message: 'Consulta inválida' });
  try {
    const { clienteId, asunto, prioridad } = parsed.data;
    const result = await query(`INSERT INTO consultas_clientes (empresa_id, cliente_id, asunto, prioridad)
      SELECT $1, c.id, $3, $4 FROM clientes c WHERE c.id = $2 AND c.empresa_id = $1 RETURNING *`,
    [req.user.empresaId, clienteId, asunto, prioridad]);
    if (!result.rowCount) return res.status(404).json({ ok: false, code: 'CLIENT_NOT_FOUND', message: 'Cliente no encontrado' });
    res.status(201).json({ ok: true, data: result.rows[0] });
  } catch (error) { next(error); }
});

router.patch('/consultas/:id', allowRoles('Administrador', 'Ventas'), async (req, res, next) => {
  const id = z.coerce.number().int().positive().safeParse(req.params.id);
  const body = z.object({ estado: z.enum(['Abierta', 'En seguimiento', 'Resuelta']) }).strict().safeParse(req.body);
  if (!id.success || !body.success) return res.status(422).json({ ok: false, code: 'VALIDATION_ERROR', message: 'Estado o ID inválido' });
  try {
    const result = await query(`UPDATE consultas_clientes SET estado = $1, actualizado_en = now()
      WHERE id = $2 AND empresa_id = $3 RETURNING *`, [body.data.estado, id.data, req.user.empresaId]);
    if (!result.rowCount) return res.status(404).json({ ok: false, code: 'NOT_FOUND', message: 'Consulta no encontrada' });
    res.json({ ok: true, data: result.rows[0] });
  } catch (error) { next(error); }
});

router.get('/opiniones', allowRoles('Administrador', 'Ventas', 'Gerencia'), async (req, res, next) => {
  try {
    const result = await query(`SELECT o.id, o.cliente_id, c.nombre AS cliente, o.puntuacion,
      o.comentario, o.creado_en FROM opiniones_clientes o
      JOIN clientes c ON c.id = o.cliente_id AND c.empresa_id = o.empresa_id
      WHERE o.empresa_id = $1 ORDER BY o.creado_en DESC, o.id DESC LIMIT 100`, [req.user.empresaId]);
    res.json({ ok: true, data: result.rows });
  } catch (error) { next(error); }
});

router.post('/opiniones', allowRoles('Administrador', 'Ventas'), async (req, res, next) => {
  const parsed = opinionSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ ok: false, code: 'VALIDATION_ERROR', message: 'Opinión inválida' });
  try {
    const { clienteId, puntuacion, comentario } = parsed.data;
    const result = await query(`INSERT INTO opiniones_clientes (empresa_id, cliente_id, puntuacion, comentario)
      SELECT $1, c.id, $3, $4 FROM clientes c WHERE c.id = $2 AND c.empresa_id = $1 RETURNING *`,
    [req.user.empresaId, clienteId, puntuacion, comentario]);
    if (!result.rowCount) return res.status(404).json({ ok: false, code: 'CLIENT_NOT_FOUND', message: 'Cliente no encontrado' });
    res.status(201).json({ ok: true, data: result.rows[0] });
  } catch (error) { next(error); }
});

export default router;
