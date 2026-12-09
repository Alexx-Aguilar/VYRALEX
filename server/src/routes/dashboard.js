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

export default router;
