import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { query } from '../config/db.js';
import { authenticate, allowRoles } from '../middlewares/auth.js';
import { recordAudit } from '../services/audit.js';

const router = Router();
const idSchema = z.coerce.number().int().positive();
const profileFields = z.object({ nombre: z.string().trim().min(2).max(120), email: z.string().trim().email().max(160) }).strict();
const roles = ['Administrador', 'Marketing', 'Ventas', 'Gerencia'];
const createSchema = profileFields.extend({ password: z.string().min(12).max(128), rol: z.enum(roles) });
const changeSchema = z.object({ rol: z.enum(roles).optional(), activo: z.boolean().optional() }).strict();
const passwordSchema = z.object({ actual: z.string().min(1), nueva: z.string().min(12).max(128) }).strict();
const invalid = (res) => res.status(422).json({ ok: false, code: 'VALIDATION_ERROR', message: 'Datos de usuario inválidos' });
const conflict = (res) => res.status(409).json({ ok: false, code: 'EMAIL_IN_USE', message: 'El correo ya está registrado' });

router.use(authenticate);

router.get('/me', async (req, res, next) => {
  try {
    const result = await query('SELECT id, nombre, email, empresa_id, activo FROM usuarios WHERE id = $1 AND empresa_id = $2', [req.user.sub, req.user.empresaId]);
    if (!result.rowCount) return res.status(404).json({ ok: false, code: 'NOT_FOUND', message: 'Perfil no encontrado' });
    res.json({ ok: true, data: result.rows[0] });
  } catch (error) { next(error); }
});

router.put('/me', async (req, res, next) => {
  const parsed = profileFields.safeParse(req.body);
  if (!parsed.success) return invalid(res);
  try {
    const result = await query(`UPDATE usuarios SET nombre = $1, email = $2
      WHERE id = $3 AND empresa_id = $4 RETURNING id, nombre, email, empresa_id`,
    [parsed.data.nombre, parsed.data.email.toLowerCase(), req.user.sub, req.user.empresaId]);
    await recordAudit({ userId: req.user.sub, action: 'perfil_actualizado', entity: 'usuario', entityId: req.user.sub });
    res.json({ ok: true, data: result.rows[0] });
  } catch (error) { if (error.code === '23505') return conflict(res); next(error); }
});

router.post('/me/password', async (req, res, next) => {
  const parsed = passwordSchema.safeParse(req.body);
  if (!parsed.success || parsed.data.actual === parsed.data.nueva) return invalid(res);
  try {
    const current = await query('SELECT password_hash FROM usuarios WHERE id = $1 AND empresa_id = $2', [req.user.sub, req.user.empresaId]);
    if (!current.rowCount || !await bcrypt.compare(parsed.data.actual, current.rows[0].password_hash)) {
      return res.status(403).json({ ok: false, code: 'INVALID_PASSWORD', message: 'Contraseña actual incorrecta' });
    }
    const hash = await bcrypt.hash(parsed.data.nueva, 12);
    await query('UPDATE usuarios SET password_hash = $1 WHERE id = $2 AND empresa_id = $3', [hash, req.user.sub, req.user.empresaId]);
    await query('UPDATE sesiones_jwt SET revocado_en = now() WHERE usuario_id = $1 AND jti <> $2 AND revocado_en IS NULL', [req.user.sub, req.user.jti]);
    await recordAudit({ userId: req.user.sub, action: 'password_actualizado', entity: 'usuario', entityId: req.user.sub });
    res.json({ ok: true, message: 'Contraseña actualizada; las otras sesiones fueron cerradas' });
  } catch (error) { next(error); }
});

router.get('/', allowRoles('Administrador'), async (req, res, next) => {
  try {
    const result = await query(`SELECT u.id, u.nombre, u.email, u.activo, u.creado_en, r.nombre AS rol
      FROM usuarios u JOIN roles r ON r.id = u.rol_id
      WHERE u.empresa_id = $1 ORDER BY u.id`, [req.user.empresaId]);
    res.json({ ok: true, data: result.rows });
  } catch (error) { next(error); }
});

router.post('/', allowRoles('Administrador'), async (req, res, next) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return invalid(res);
  try {
    const hash = await bcrypt.hash(parsed.data.password, 12);
    const result = await query(`INSERT INTO usuarios (empresa_id, nombre, email, password_hash, rol_id)
      SELECT $1, $2, $3, $4, r.id FROM roles r WHERE r.nombre = $5
      RETURNING id, nombre, email, activo`, [req.user.empresaId, parsed.data.nombre,
      parsed.data.email.toLowerCase(), hash, parsed.data.rol]);
    if (!result.rowCount) return invalid(res);
    await recordAudit({ userId: req.user.sub, action: 'usuario_creado', entity: 'usuario', entityId: result.rows[0].id,
      details: { rol: parsed.data.rol } });
    res.status(201).json({ ok: true, data: { ...result.rows[0], rol: parsed.data.rol } });
  } catch (error) { if (error.code === '23505') return conflict(res); next(error); }
});

router.patch('/:id', allowRoles('Administrador'), async (req, res, next) => {
  const id = idSchema.safeParse(req.params.id);
  const parsed = changeSchema.safeParse(req.body);
  if (!id.success || !parsed.success || !Object.keys(parsed.data).length) return invalid(res);
  if (id.data === Number(req.user.sub)) return res.status(409).json({ ok: false, code: 'SELF_CHANGE', message: 'No puedes cambiar tu propio rol o estado' });
  try {
    const { rol, activo } = parsed.data;
    const result = await query(`UPDATE usuarios u SET
      rol_id = COALESCE((SELECT id FROM roles WHERE nombre = $1), u.rol_id),
      activo = COALESCE($2, u.activo)
      WHERE u.id = $3 AND u.empresa_id = $4
      RETURNING u.id, u.nombre, u.email, u.activo`, [rol ?? null, activo ?? null, id.data, req.user.empresaId]);
    if (!result.rowCount) return res.status(404).json({ ok: false, code: 'NOT_FOUND', message: 'Usuario no encontrado' });
    if (activo === false) await query('UPDATE sesiones_jwt SET revocado_en = now() WHERE usuario_id = $1 AND revocado_en IS NULL', [id.data]);
    await recordAudit({ userId: req.user.sub, action: 'usuario_actualizado', entity: 'usuario', entityId: id.data,
      details: { ...(rol ? { rol } : {}), ...(activo !== undefined ? { activo } : {}) } });
    res.json({ ok: true, data: result.rows[0] });
  } catch (error) { next(error); }
});

export default router;
