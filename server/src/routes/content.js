import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/db.js';
import { authenticate, allowRoles } from '../middlewares/auth.js';

const router = Router();
const idSchema = z.coerce.number().int().positive();
const fields = z.object({
  titulo: z.string().trim().min(2).max(150),
  cuerpo: z.string().trim().max(10000).nullable().optional(),
  formato: z.string().trim().max(80).nullable().optional(),
  estado: z.enum(['idea', 'borrador', 'programado']),
  fechaPlanificada: z.string().date().nullable().optional(),
  campanaId: z.number().int().positive().nullable().optional()
}).strict();
const validSchedule = (data) => data.estado !== 'programado' || Boolean(data.fechaPlanificada);
const invalid = (res) => res.status(422).json({ ok: false, code: 'VALIDATION_ERROR', message: 'Datos de contenido inválidos o fecha planificada faltante' });

router.use(authenticate);

router.get('/', allowRoles('Administrador', 'Marketing', 'Gerencia'), async (req, res, next) => {
  try {
    const result = await query(`SELECT ct.*, c.nombre AS campana FROM contenidos ct
      LEFT JOIN campanas c ON c.id = ct.campana_id AND c.empresa_id = ct.empresa_id
      WHERE ct.empresa_id = $1 ORDER BY ct.fecha_planificada ASC NULLS LAST, ct.id DESC`, [req.user.empresaId]);
    res.json({ ok: true, data: result.rows });
  } catch (error) { next(error); }
});

router.post('/', allowRoles('Marketing'), async (req, res, next) => {
  try {
    const parsed = fields.safeParse(req.body);
    if (!parsed.success || !validSchedule(parsed.data)) return invalid(res);
    const item = parsed.data;
    const result = await query(`INSERT INTO contenidos
      (empresa_id, campana_id, autor_id, titulo, cuerpo, formato, estado, fecha_planificada)
      SELECT $1, c.id, $3, $4, $5, $6, $7, $8 FROM (SELECT 1) seed
      LEFT JOIN campanas c ON c.id = $2 AND c.empresa_id = $1
      WHERE $2::int IS NULL OR c.id IS NOT NULL RETURNING *`,
    [req.user.empresaId, item.campanaId ?? null, req.user.sub, item.titulo,
      item.cuerpo || null, item.formato || null, item.estado, item.fechaPlanificada ?? null]);
    if (!result.rowCount) return res.status(422).json({ ok: false, code: 'INVALID_CAMPAIGN', message: 'La campaña no pertenece a esta empresa' });
    res.status(201).json({ ok: true, data: result.rows[0] });
  } catch (error) { next(error); }
});

router.put('/:id', allowRoles('Marketing'), async (req, res, next) => {
  try {
    const id = idSchema.safeParse(req.params.id);
    const parsed = fields.partial().safeParse(req.body);
    if (!id.success || !parsed.success || !Object.keys(parsed.data).length) return invalid(res);
    const current = await query('SELECT * FROM contenidos WHERE empresa_id = $1 AND id = $2', [req.user.empresaId, id.data]);
    if (!current.rowCount) return res.status(404).json({ ok: false, code: 'NOT_FOUND', message: 'Contenido no encontrado' });
    const item = { ...current.rows[0], ...parsed.data };
    if (item.estado === 'programado' && !(parsed.data.fechaPlanificada ?? item.fecha_planificada)) return invalid(res);
    const result = await query(`UPDATE contenidos SET titulo = $1, cuerpo = $2, formato = $3,
      estado = $4, fecha_planificada = $5, campana_id = $6, actualizado_en = now()
      WHERE empresa_id = $7 AND id = $8 AND ($6::int IS NULL OR EXISTS
        (SELECT 1 FROM campanas c WHERE c.id = $6 AND c.empresa_id = contenidos.empresa_id)) RETURNING *`,
    [item.titulo, item.cuerpo || null, item.formato || null, item.estado,
      parsed.data.fechaPlanificada !== undefined ? parsed.data.fechaPlanificada : item.fecha_planificada,
      parsed.data.campanaId !== undefined ? parsed.data.campanaId : item.campana_id,
      req.user.empresaId, id.data]);
    if (!result.rowCount) return res.status(422).json({ ok: false, code: 'INVALID_CAMPAIGN', message: 'La campaña no pertenece a esta empresa' });
    res.json({ ok: true, data: result.rows[0] });
  } catch (error) { next(error); }
});

router.delete('/:id', allowRoles('Marketing'), async (req, res, next) => {
  try {
    const id = idSchema.safeParse(req.params.id);
    if (!id.success) return invalid(res);
    const result = await query('DELETE FROM contenidos WHERE empresa_id = $1 AND id = $2', [req.user.empresaId, id.data]);
    if (!result.rowCount) return res.status(404).json({ ok: false, code: 'NOT_FOUND', message: 'Contenido no encontrado' });
    res.status(204).send();
  } catch (error) { next(error); }
});

export default router;
