import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/db.js';
import { authenticate, allowRoles } from '../middlewares/auth.js';

const router = Router();
const saleSchema = z.object({
  oportunidadId: z.number().int().positive(),
  clienteId: z.number().int().positive().optional(),
  monto: z.number().nonnegative(),
  moneda: z.enum(['CRC', 'USD']),
  tipoCambio: z.number().positive().optional(),
  montoCrc: z.number().nonnegative().optional(),
  fechaVenta: z.string().date().optional()
}).superRefine((sale, context) => {
  if (sale.moneda === 'USD' && (sale.tipoCambio === undefined || sale.montoCrc === undefined)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['tipoCambio'], message: 'Las ventas en USD requieren tipo de cambio y monto CRC' });
  }
});

router.use(authenticate);

router.get('/', allowRoles('Administrador', 'Ventas', 'Gerencia'), async (req, res, next) => {
  try {
    const result = await query('SELECT v.*, c.nombre AS cliente, o.id AS oportunidad FROM ventas v LEFT JOIN clientes c ON c.id = v.cliente_id JOIN oportunidades o ON o.id = v.oportunidad_id WHERE v.empresa_id = $1 ORDER BY v.fecha_venta DESC, v.id DESC', [req.user.empresaId]);
    res.json({ ok: true, data: result.rows });
  } catch (error) { next(error); }
});

router.post('/', allowRoles('Administrador', 'Ventas'), async (req, res, next) => {
  try {
    const parsed = saleSchema.safeParse(req.body);
    if (!parsed.success) return res.status(422).json({ ok: false, code: 'VALIDATION_ERROR', message: 'Datos de venta inválidos' });
    const sale = parsed.data;
    const result = await query(`INSERT INTO ventas
      (empresa_id, oportunidad_id, cliente_id, responsable_id, monto, moneda, tipo_cambio, monto_crc, fecha_venta)
      SELECT $1, o.id, c.id, $3, $4, $5, $6, $7, COALESCE($8, CURRENT_DATE)
      FROM oportunidades o JOIN etapas_comerciales e ON e.id = o.etapa_id
      LEFT JOIN clientes c ON c.id = $2 AND c.empresa_id = $1
      WHERE o.id = $9 AND o.empresa_id = $1 AND e.nombre = 'Ganado'
        AND ($2::int IS NULL OR c.id IS NOT NULL) RETURNING *`,
      [req.user.empresaId, sale.clienteId || null, req.user.sub, sale.monto, sale.moneda,
        sale.tipoCambio || null, sale.montoCrc || null, sale.fechaVenta || null, sale.oportunidadId]);
    if (!result.rowCount) return res.status(422).json({ ok: false, code: 'INVALID_RELATION', message: 'La oportunidad debe estar ganada y el cliente debe pertenecer a esta empresa' });
    res.status(201).json({ ok: true, data: result.rows[0] });
  } catch (error) { next(error); }
});

export default router;
