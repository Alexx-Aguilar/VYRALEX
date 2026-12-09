import { Router } from 'express';
import { z } from 'zod';
import { authenticate, allowRoles } from '../middlewares/auth.js';
import { fetchBccrIndicator, BccrConfigurationError } from '../services/bccr.js';

const router = Router();
const querySchema = z.object({
  fecha: z.string().date().optional(),
  indicador: z.coerce.number().int().positive().optional()
});

router.use(authenticate, allowRoles('Administrador', 'Marketing', 'Ventas', 'Gerencia'));

router.get('/tipo-cambio', async (req, res, next) => {
  try {
    const parsed = querySchema.safeParse(req.query);
    if (!parsed.success) return res.status(422).json({ ok: false, code: 'VALIDATION_ERROR', message: 'Fecha o indicador inválido' });
    const date = parsed.data.fecha || new Date().toISOString().slice(0, 10);
    const data = await fetchBccrIndicator({ indicator: parsed.data.indicador, date });
    res.json({ ok: true, data });
  } catch (error) {
    if (error instanceof BccrConfigurationError) return res.status(503).json({ ok: false, code: error.code, message: error.message });
    next(error);
  }
});

export default router;
