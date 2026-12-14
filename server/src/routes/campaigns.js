import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/db.js';
import { authenticate, allowRoles } from '../middlewares/auth.js';

const router = Router();
const idSchema = z.coerce.number().int().positive();
const optionalText = (min, max) => z.string().trim().min(min).max(max).optional().nullable();
const campaignFields = z.object({
  nombre: z.string().trim().min(2).max(150),
  canalId: z.number().int().positive(),
  presupuesto: z.number().finite().nonnegative(),
  moneda: z.enum(['CRC', 'USD']),
  fechaInicio: z.string().date().optional().nullable(),
  fechaFin: z.string().date().optional().nullable(),
  objetivo: optionalText(3, 1000), audiencia: optionalText(5, 1000),
  kpiPrincipal: optionalText(3, 160), formato: optionalText(3, 160),
  titular: optionalText(5, 200), cuerpo: optionalText(15, 10000), cta: optionalText(3, 160),
  plataforma: optionalText(3, 160), destinoUrl: optionalText(3, 500)
}).strict();
const campaignSchema = campaignFields.refine((c) => !c.fechaInicio || !c.fechaFin || c.fechaFin >= c.fechaInicio, {
  path: ['fechaFin'], message: 'La fecha final debe ser posterior al inicio'
});
const columns = {
  nombre: 'nombre', canalId: 'canal_id', presupuesto: 'presupuesto', moneda: 'moneda',
  fechaInicio: 'fecha_inicio', fechaFin: 'fecha_fin', objetivo: 'objetivo',
  audiencia: 'audiencia', kpiPrincipal: 'kpi_principal', formato: 'formato',
  titular: 'titular', cuerpo: 'cuerpo', cta: 'cta', plataforma: 'plataforma', destinoUrl: 'destino_url'
};
const invalid = (res) => res.status(422).json({ ok: false, code: 'VALIDATION_ERROR', message: 'Datos de campaña inválidos' });

router.use(authenticate);

router.get('/canales', allowRoles('Administrador', 'Marketing', 'Gerencia'), async (_req, res, next) => {
  try {
    const result = await query('SELECT id, nombre FROM canales_marketing ORDER BY nombre');
    res.json({ ok: true, data: result.rows });
  } catch (error) { next(error); }
});

router.get('/', allowRoles('Administrador', 'Marketing', 'Gerencia'), async (req, res, next) => {
  try {
    const result = await query(`SELECT c.*, cm.nombre AS canal FROM campanas c
      JOIN canales_marketing cm ON cm.id = c.canal_id
      WHERE c.empresa_id = $1 ORDER BY c.id DESC`, [req.user.empresaId]);
    res.json({ ok: true, data: result.rows });
  } catch (error) { next(error); }
});

router.post('/', allowRoles('Administrador', 'Marketing'), async (req, res, next) => {
  try {
    const parsed = campaignSchema.safeParse(req.body);
    if (!parsed.success) return invalid(res);
    const c = parsed.data;
    const result = await query(`INSERT INTO campanas (empresa_id, canal_id, nombre, presupuesto,
      moneda, estado, fecha_inicio, fecha_fin, objetivo, audiencia, kpi_principal, formato,
      titular, cuerpo, cta, plataforma, destino_url)
      SELECT $1, cm.id, $3, $4, $5, 'borrador', $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16
      FROM canales_marketing cm WHERE cm.id = $2 RETURNING *`,
      [req.user.empresaId, c.canalId, c.nombre, c.presupuesto, c.moneda,
        c.fechaInicio || null, c.fechaFin || null, c.objetivo || null, c.audiencia || null,
        c.kpiPrincipal || null, c.formato || null, c.titular || null, c.cuerpo || null,
        c.cta || null, c.plataforma || null, c.destinoUrl || null]);
    if (!result.rowCount) return res.status(422).json({ ok: false, code: 'INVALID_CHANNEL', message: 'Canal no registrado' });
    res.status(201).json({ ok: true, data: result.rows[0] });
  } catch (error) { next(error); }
});

router.put('/:id', allowRoles('Administrador', 'Marketing'), async (req, res, next) => {
  try {
    if (!idSchema.safeParse(req.params.id).success) return invalid(res);
    const parsed = campaignFields.partial().safeParse(req.body);
    if (!parsed.success) return invalid(res);
    const entries = Object.entries(parsed.data);
    if (!entries.length) return res.status(422).json({ ok: false, code: 'EMPTY_UPDATE', message: 'No hay cambios' });
    const existing = await query('SELECT * FROM campanas WHERE empresa_id = $1 AND id = $2', [req.user.empresaId, Number(req.params.id)]);
    if (!existing.rowCount) return res.status(404).json({ ok: false, code: 'NOT_FOUND', message: 'Campaña no encontrada' });
    if (existing.rows[0].estado === 'activa') return res.status(409).json({ ok: false, code: 'ACTIVE_CAMPAIGN', message: 'La campaña activa no puede editarse' });
    const merged = { ...existing.rows[0], ...Object.fromEntries(entries.map(([key, value]) => [columns[key], value])) };
    if (merged.fecha_inicio && merged.fecha_fin && String(merged.fecha_fin).slice(0, 10) < String(merged.fecha_inicio).slice(0, 10)) return invalid(res);
    if (parsed.data.canalId !== undefined) {
      const channel = await query('SELECT id FROM canales_marketing WHERE id = $1', [parsed.data.canalId]);
      if (!channel.rowCount) return res.status(422).json({ ok: false, code: 'INVALID_CHANNEL', message: 'Canal no registrado' });
    }
    const values = entries.map(([, value]) => value);
    values.push(req.user.empresaId, Number(req.params.id));
    const set = entries.map(([key], index) => `${columns[key]} = $${index + 1}`).join(', ');
    const result = await query(`UPDATE campanas SET ${set}, aprobado_por = NULL, aprobado_en = NULL
      WHERE empresa_id = $${values.length - 1} AND id = $${values.length} RETURNING *`, values);
    res.json({ ok: true, data: result.rows[0] });
  } catch (error) { next(error); }
});

router.post('/:id/aprobar', allowRoles('Administrador', 'Marketing'), async (req, res, next) => {
  try {
    if (!idSchema.safeParse(req.params.id).success) return invalid(res);
    const result = await query(`UPDATE campanas SET aprobado_por = $1, aprobado_en = now()
      WHERE empresa_id = $2 AND id = $3 AND estado = 'borrador'
      AND NULLIF(TRIM(objetivo), '') IS NOT NULL AND NULLIF(TRIM(audiencia), '') IS NOT NULL
      AND NULLIF(TRIM(kpi_principal), '') IS NOT NULL AND NULLIF(TRIM(formato), '') IS NOT NULL
      AND NULLIF(TRIM(titular), '') IS NOT NULL AND NULLIF(TRIM(cuerpo), '') IS NOT NULL
      AND NULLIF(TRIM(cta), '') IS NOT NULL AND NULLIF(TRIM(plataforma), '') IS NOT NULL
      AND NULLIF(TRIM(destino_url), '') IS NOT NULL RETURNING *`,
      [req.user.sub, req.user.empresaId, Number(req.params.id)]);
    if (!result.rowCount) return res.status(409).json({ ok: false, code: 'NOT_READY', message: 'La campaña debe estar completa y en borrador' });
    res.json({ ok: true, data: result.rows[0] });
  } catch (error) { next(error); }
});

router.post('/:id/activar', allowRoles('Administrador', 'Marketing'), async (req, res, next) => {
  try {
    if (!idSchema.safeParse(req.params.id).success) return invalid(res);
    const result = await query(`UPDATE campanas SET estado = 'activa'
      WHERE empresa_id = $1 AND id = $2 AND estado = 'borrador'
      AND aprobado_por IS NOT NULL AND aprobado_en IS NOT NULL
      AND NULLIF(TRIM(objetivo), '') IS NOT NULL AND NULLIF(TRIM(audiencia), '') IS NOT NULL
      AND NULLIF(TRIM(kpi_principal), '') IS NOT NULL AND NULLIF(TRIM(formato), '') IS NOT NULL
      AND NULLIF(TRIM(titular), '') IS NOT NULL AND NULLIF(TRIM(cuerpo), '') IS NOT NULL
      AND NULLIF(TRIM(cta), '') IS NOT NULL AND NULLIF(TRIM(plataforma), '') IS NOT NULL
      AND NULLIF(TRIM(destino_url), '') IS NOT NULL RETURNING *`,
      [req.user.empresaId, Number(req.params.id)]);
    if (!result.rowCount) return res.status(409).json({ ok: false, code: 'NOT_READY', message: 'La campaña no está aprobada o completa' });
    res.json({ ok: true, data: result.rows[0] });
  } catch (error) { next(error); }
});

router.delete('/:id', allowRoles('Administrador', 'Marketing'), async (req, res, next) => {
  try {
    if (!idSchema.safeParse(req.params.id).success) return invalid(res);
    const result = await query('DELETE FROM campanas WHERE empresa_id = $1 AND id = $2', [req.user.empresaId, Number(req.params.id)]);
    if (!result.rowCount) return res.status(404).json({ ok: false, code: 'NOT_FOUND', message: 'Campaña no encontrada' });
    res.status(204).send();
  } catch (error) { next(error); }
});

export default router;
