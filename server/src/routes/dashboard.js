import { Router } from 'express';
import { query } from '../config/db.js';
import { authenticate, allowRoles } from '../middlewares/auth.js';

const router = Router();
router.use(authenticate, allowRoles('Administrador', 'Marketing', 'Ventas', 'Gerencia'));

router.get('/summary', async (req, res, next) => {
  try {
    const [campaigns, prospects, clients, opportunities, pipeline] = await Promise.all([
      query('SELECT COUNT(*)::int AS total FROM campanas WHERE empresa_id = $1', [req.user.empresaId]),
      query('SELECT COUNT(*)::int AS total FROM prospectos WHERE empresa_id = $1', [req.user.empresaId]),
      query('SELECT COUNT(*)::int AS total FROM clientes WHERE empresa_id = $1', [req.user.empresaId]),
      query('SELECT COUNT(*)::int AS total FROM oportunidades WHERE empresa_id = $1', [req.user.empresaId]),
      query('SELECT COALESCE(SUM(monto_estimado), 0)::numeric AS total FROM oportunidades WHERE empresa_id = $1', [req.user.empresaId])
    ]);
    res.json({ ok: true, data: { campaigns: campaigns.rows[0].total, prospects: prospects.rows[0].total, clients: clients.rows[0].total, opportunities: opportunities.rows[0].total, pipelineValue: pipeline.rows[0].total } });
  } catch (error) { next(error); }
});

router.get('/notifications', async (req, res, next) => {
  if (!['Administrador', 'Ventas', 'Gerencia'].includes(req.user.role)) {
    return res.json({ ok: true, data: [] });
  }
  try {
    const result = await query(`SELECT o.id, o.proximo_seguimiento::text AS proximo_seguimiento
      FROM oportunidades o JOIN etapas_comerciales e ON e.id = o.etapa_id
      WHERE o.empresa_id = $1 AND o.proximo_seguimiento < CURRENT_DATE
        AND e.nombre <> 'Ganado'
        AND (o.responsable_id = $2 OR $3 IN ('Administrador', 'Gerencia'))
      ORDER BY o.proximo_seguimiento, o.id LIMIT 10`,
    [req.user.empresaId, req.user.sub, req.user.role]);
    res.json({ ok: true, data: result.rows.map((row) => ({
      id: row.id,
      title: `Seguimiento vencido · oportunidad #${row.id}`,
      detail: `Programado para ${String(row.proximo_seguimiento).slice(0, 10)}`,
      module: 'crm', subView: 'actividades'
    })) });
  } catch (error) { next(error); }
});

export default router;
