import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/db.js';
import { authenticate, allowRoles } from '../middlewares/auth.js';

const router = Router();
const clientFields = z.object({
  prospectoId: z.number().int().positive().optional(),
  nombre: z.string().min(2).max(150),
  email: z.string().email().optional(),
  telefono: z.string().min(7).max(40).optional()
});
const clientSchema = clientFields.refine((data) => data.email || data.telefono, { message: 'Debe proporcionar email o teléfono' });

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

router.put('/:id', allowRoles('Administrador', 'Ventas'), async (req, res, next) => {
  try {
    const parsed = clientFields.partial().extend({
      email: z.string().email().nullable().optional(),
      telefono: z.string().min(7).max(40).nullable().optional()
    }).safeParse(req.body);
    if (!parsed.success) return res.status(422).json({ ok: false, code: 'VALIDATION_ERROR', message: 'Datos de cliente inválidos' });
    const fields = parsed.data;
    const allowed = { prospectoId: 'prospecto_id', nombre: 'nombre', email: 'email', telefono: 'telefono' };
    const entries = Object.entries(fields);
    if (!entries.length) return res.status(422).json({ ok: false, code: 'EMPTY_UPDATE', message: 'No hay cambios' });
    if (fields.email !== undefined || fields.telefono !== undefined) {
      const current = await query('SELECT email, telefono FROM clientes WHERE empresa_id = $1 AND id = $2', [req.user.empresaId, req.params.id]);
      if (!current.rowCount) return res.status(404).json({ ok: false, code: 'NOT_FOUND', message: 'Cliente no encontrado' });
      const email = fields.email === undefined ? current.rows[0].email : fields.email;
      const telefono = fields.telefono === undefined ? current.rows[0].telefono : fields.telefono;
      if (!email && !telefono) return res.status(422).json({ ok: false, code: 'VALIDATION_ERROR', message: 'Debe proporcionar email o teléfono' });
    }
    const set = entries.map(([key], index) => `${allowed[key]} = $${index + 1}`).join(', ');
    const values = entries.map(([, value]) => value ?? null);
    values.push(req.user.empresaId, req.params.id);
    let prospectCondition = '';
    if (fields.prospectoId != null) {
      values.push(fields.prospectoId);
      prospectCondition = ` AND EXISTS (SELECT 1 FROM prospectos p WHERE p.id = $${values.length} AND p.empresa_id = clientes.empresa_id)`;
    }
    const result = await query(`UPDATE clientes SET ${set} WHERE empresa_id = $${entries.length + 1} AND id = $${entries.length + 2}${prospectCondition} RETURNING *`, values);
    if (!result.rowCount) return res.status(404).json({ ok: false, code: 'NOT_FOUND', message: 'Cliente no encontrado' });
    res.json({ ok: true, data: result.rows[0] });
  } catch (error) { next(error); }
});

router.delete('/:id', allowRoles('Administrador', 'Ventas'), async (req, res, next) => {
  try {
    const result = await query('DELETE FROM clientes WHERE empresa_id = $1 AND id = $2', [req.user.empresaId, req.params.id]);
    if (!result.rowCount) return res.status(404).json({ ok: false, code: 'NOT_FOUND', message: 'Cliente no encontrado' });
    res.status(204).send();
  } catch (error) { next(error); }
});

export default router;
