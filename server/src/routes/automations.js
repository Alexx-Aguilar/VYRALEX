import { Router } from 'express';
import { timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { getPool, query } from '../config/db.js';
import { authenticate, allowRoles } from '../middlewares/auth.js';

const router = Router();
const leadSchema = z.object({
  claveExterna: z.string().trim().min(8).max(120),
  campanaId: z.number().int().positive(),
  nombre: z.string().trim().min(2).max(150),
  email: z.string().trim().email().max(160).optional(),
  telefono: z.string().trim().min(7).max(40).optional()
}).strict().refine((data) => data.email || data.telefono, { message: 'Correo o teléfono requerido' });

router.get('/ejecuciones', authenticate, allowRoles('Administrador', 'Marketing', 'Ventas', 'Gerencia'), async (req, res, next) => {
  try {
    const result = await query(`SELECT id, flujo_codigo, estado, prospecto_id, creado_en, actualizado_en
      FROM automatizacion_ejecuciones WHERE empresa_id = $1
      ORDER BY creado_en DESC, id DESC LIMIT 50`, [req.user.empresaId]);
    res.json({ ok: true, data: result.rows });
  } catch (error) { next(error); }
});

router.use((req, res, next) => {
  const configured = process.env.N8N_WEBHOOK_SECRET;
  const companyId = Number(process.env.N8N_COMPANY_ID);
  if (!configured || !Number.isInteger(companyId) || companyId <= 0) {
    return res.status(503).json({ ok: false, code: 'AUTOMATION_NOT_CONFIGURED', message: 'Integración n8n no configurada' });
  }
  const incoming = req.get('x-vyralex-webhook-secret') || '';
  const expected = Buffer.from(configured);
  const actual = Buffer.from(incoming);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return res.status(401).json({ ok: false, code: 'UNAUTHORIZED', message: 'Credencial de integración inválida' });
  }
  req.automationCompanyId = companyId;
  next();
});

router.post('/wf01/prospecto', async (req, res, next) => {
  const parsed = leadSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ ok: false, code: 'VALIDATION_ERROR', message: 'Datos de prospecto inválidos' });
  const lead = parsed.data;
  let client;
  try {
    client = await getPool().connect();
    await client.query('BEGIN');
    const campaign = await client.query(`SELECT id FROM campanas
      WHERE empresa_id = $1 AND id = $2 AND estado = 'activa'`,
      [req.automationCompanyId, lead.campanaId]);
    if (!campaign.rowCount) {
      await client.query('ROLLBACK');
      return res.status(422).json({ ok: false, code: 'CAMPAIGN_NOT_ACTIVE', message: 'La campaña no existe o no está activa' });
    }
    const claim = await client.query(`INSERT INTO automatizacion_ejecuciones
      (empresa_id, flujo_codigo, clave_externa, estado)
      VALUES ($1, 'WF-01', $2, 'pendiente') ON CONFLICT DO NOTHING RETURNING id`,
      [req.automationCompanyId, lead.claveExterna]);
    if (!claim.rowCount) {
      await client.query('ROLLBACK');
      return res.json({ ok: true, duplicate: true, message: 'Evento ya procesado' });
    }
    const inserted = await client.query(`INSERT INTO prospectos
      (empresa_id, campana_id, nombre, email, telefono, estado)
      VALUES ($1, $2, $3, $4, $5, 'nuevo') ON CONFLICT DO NOTHING RETURNING id`,
      [req.automationCompanyId, lead.campanaId, lead.nombre,
        lead.email?.toLowerCase() || null, lead.telefono || null]);
    const state = inserted.rowCount ? 'completada' : 'duplicada';
    await client.query('UPDATE automatizacion_ejecuciones SET estado = $1, prospecto_id = $2, actualizado_en = now() WHERE id = $3',
      [state, inserted.rows[0]?.id || null, claim.rows[0].id]);
    await client.query('COMMIT');
    res.status(inserted.rowCount ? 201 : 200).json({ ok: true, duplicate: !inserted.rowCount,
      data: inserted.rowCount ? { id: inserted.rows[0].id } : null });
  } catch (error) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    next(error);
  } finally { client?.release(); }
});

router.get('/wf02/pendientes', async (req, res, next) => {
  try {
    const result = await query(`SELECT o.id, o.proximo_seguimiento, u.email AS responsable_email
      FROM oportunidades o JOIN etapas_comerciales e ON e.id = o.etapa_id
      JOIN usuarios u ON u.id = o.responsable_id AND u.empresa_id = o.empresa_id
      WHERE o.empresa_id = $1 AND o.proximo_seguimiento < CURRENT_DATE
      AND e.nombre <> 'Ganado' AND u.activo = true
      ORDER BY o.proximo_seguimiento, o.id LIMIT 100`, [req.automationCompanyId]);
    res.json({ ok: true, data: result.rows });
  } catch (error) { next(error); }
});

router.get('/wf03/resumen', async (req, res, next) => {
  try {
    const result = await query(`SELECT
      (SELECT COUNT(*)::int FROM campanas WHERE empresa_id = $1 AND estado = 'activa') AS campanas_activas,
      (SELECT COUNT(*)::int FROM prospectos WHERE empresa_id = $1) AS prospectos,
      (SELECT COUNT(*)::int FROM oportunidades WHERE empresa_id = $1) AS oportunidades,
      (SELECT COUNT(*)::int FROM ventas WHERE empresa_id = $1 AND estado = 'confirmada') AS ventas,
      (SELECT COALESCE(SUM(CASE WHEN moneda = 'CRC' THEN monto ELSE monto_crc END), 0)
         FROM ventas WHERE empresa_id = $1 AND estado = 'confirmada') AS ingresos_crc`,
      [req.automationCompanyId]);
    res.json({ ok: true, data: result.rows[0] });
  } catch (error) { next(error); }
});

export default router;
