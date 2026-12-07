import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/db.js';
import { authenticate, allowRoles } from '../middlewares/auth.js';

const router = Router();
const prospectSchema = z.object({
  campanaId: z.number().int().positive().optional(),
  nombre: z.string().min(2).max(150),
  email: z.string().email().optional(),
  telefono: z.string().min(7).max(40).optional(),
  estado: z.enum(['nuevo', 'contactado', 'descartado']).default('nuevo')
}).refine((data) => data.email || data.telefono, { message: 'Debe proporcionar email o teléfono' });

router.use(authenticate);

router.get('/', allowRoles('Administrador', 'Marketing', 'Ventas', 'Gerencia'), async (req, res, next) => {
  try {
    const result = await query('SELECT * FROM prospectos WHERE empresa_id = $1 ORDER BY id DESC', [req.user.empresaId]);
    res.json({ ok: true, data: result.rows });
  } catch (error) { next(error); }
});

router.post('/', allowRoles('Administrador', 'Ventas'), async (req, res, next) => {
  try {
    const parsed = prospectSchema.safeParse(req.body);
    if (!parsed.success) return res.status(422).json({ ok: false, code: 'VALIDATION_ERROR', message: 'Datos de prospecto inválidos' });
    const p = parsed.data;
    const duplicate = await query('SELECT id FROM prospectos WHERE empresa_id = $1 AND (email = $2 OR telefono = $3) LIMIT 1', [req.user.empresaId, p.email || null, p.telefono || null]);
    if (duplicate.rowCount) return res.status(409).json({ ok: false, code: 'DUPLICATE_PROSPECT', message: 'El prospecto ya existe' });
    const result = await query('INSERT INTO prospectos (empresa_id, campana_id, nombre, email, telefono, estado) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *', [req.user.empresaId, p.campanaId || null, p.nombre, p.email || null, p.telefono || null, p.estado]);
    res.status(201).json({ ok: true, data: result.rows[0] });
  } catch (error) { next(error); }
});

export default router;

