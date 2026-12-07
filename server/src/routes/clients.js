import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/db.js';
import { authenticate, allowRoles } from '../middlewares/auth.js';

const router = Router();
const clientSchema = z.object({
  prospectoId: z.number().int().positive().optional(),
  nombre: z.string().min(2).max(150),
  email: z.string().email().optional(),
  telefono: z.string().min(7).max(40).optional()
}).refine((data) => data.email || data.telefono, { message: 'Debe proporcionar email o teléfono' });

router.use(authenticate);

router.get('/', allowRoles('Administrador', 'Marketing', 'Ventas', 'Gerencia'), async (req, res, next) => {
  try {
    const result = await query('SELECT * FROM clientes WHERE empresa_id = $1 ORDER BY id DESC', [req.user.empresaId]);
    res.json({ ok: true, data: result.rows });
  } catch (error) { next(error); }
});

router.post('/', allowRoles('Administrador', 'Ventas'), async (req, res, next) => {
  try {
    const parsed = clientSchema.safeParse(req.body);
    if (!parsed.success) return res.status(422).json({ ok: false, code: 'VALIDATION_ERROR', message: 'Datos de cliente inválidos' });
    const client = parsed.data;
    if (client.prospectoId) {
      const prospect = await query('SELECT id FROM prospectos WHERE id = $1 AND empresa_id = $2', [client.prospectoId, req.user.empresaId]);
      if (!prospect.rowCount) return res.status(404).json({ ok: false, code: 'PROSPECT_NOT_FOUND', message: 'El prospecto no existe en la empresa' });
    }
    const result = await query('INSERT INTO clientes (empresa_id, prospecto_id, nombre, email, telefono) VALUES ($1,$2,$3,$4,$5) RETURNING *', [req.user.empresaId, client.prospectoId || null, client.nombre, client.email || null, client.telefono || null]);
    res.status(201).json({ ok: true, data: result.rows[0] });
  } catch (error) { next(error); }
});

export default router;
