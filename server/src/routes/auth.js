import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { getEnv } from '../config/env.js';
import { query } from '../config/db.js';
import { authenticate } from '../middlewares/auth.js';
import { recordAudit } from '../services/audit.js';
import { confirmPasswordReset, createPasswordReset, PasswordResetConfigurationError } from '../services/passwordReset.js';

const router = Router();
const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8)
});
const resetRequestSchema = z.object({ email: z.string().email() });
const resetConfirmSchema = z.object({ token: z.string().min(32), password: z.string().min(12).max(128) });

router.post('/password-reset/request', async (req, res, next) => {
  try {
    if (process.env.PASSWORD_RESET_DEV_MODE === 'true' && !process.env.PASSWORD_RESET_WEBHOOK_URL) {
      const loopback = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.ip);
      if (process.env.NODE_ENV === 'production' || !loopback) {
        return res.status(403).json({ ok: false, code: 'DEV_RESET_LOCAL_ONLY', message: 'La recuperación de desarrollo solo está disponible localmente' });
      }
    }
    const parsed = resetRequestSchema.safeParse(req.body);
    if (!parsed.success) return res.status(422).json({ ok: false, code: 'VALIDATION_ERROR', message: 'Correo inválido' });
    const result = await createPasswordReset(parsed.data.email);
    if (result.developmentToken) return res.status(202).json({ ok: true, message: 'Solicitud registrada en modo desarrollo', developmentToken: result.developmentToken });
    res.status(202).json({ ok: true, message: 'Si el correo existe, recibirás instrucciones de recuperación' });
  } catch (error) {
    if (error instanceof PasswordResetConfigurationError) return res.status(503).json({ ok: false, code: error.code, message: error.message });
    next(error);
  }
});

router.post('/password-reset/confirm', async (req, res, next) => {
  try {
    const parsed = resetConfirmSchema.safeParse(req.body);
    if (!parsed.success) return res.status(422).json({ ok: false, code: 'VALIDATION_ERROR', message: 'Token o contraseña inválidos' });
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const confirmed = await confirmPasswordReset(parsed.data.token, passwordHash);
    if (!confirmed) return res.status(400).json({ ok: false, code: 'INVALID_RESET_TOKEN', message: 'El token es inválido, usado o expiró' });
    res.json({ ok: true, message: 'Contraseña actualizada. Inicia sesión nuevamente.' });
  } catch (error) { next(error); }
});

router.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(422).json({ ok: false, code: 'VALIDATION_ERROR', message: 'Credenciales inválidas' });
    }

    const { email, password } = parsed.data;
    const result = await query(
      `SELECT u.id, u.nombre, u.email, u.password_hash, u.empresa_id, r.nombre AS rol
       FROM usuarios u JOIN roles r ON r.id = u.rol_id
       WHERE lower(u.email) = lower($1) AND u.activo = true`,
      [email]
    );
    const user = result.rows[0];
    const valid = user ? await bcrypt.compare(password, user.password_hash) : false;

    if (!valid) {
      return res.status(401).json({ ok: false, code: 'INVALID_CREDENTIALS', message: 'Correo o contraseña incorrectos' });
    }

    const env = getEnv();
    const jti = randomUUID();
    const token = jwt.sign(
      { sub: user.id, role: user.rol, empresaId: user.empresa_id, name: user.nombre, jti },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn }
    );
    const decoded = jwt.decode(token);
    await query('INSERT INTO sesiones_jwt (usuario_id, jti, expira_en) VALUES ($1, $2, to_timestamp($3))', [user.id, jti, decoded.exp]);
    await recordAudit({ userId: user.id, action: 'login_exitoso', entity: 'sesion', details: { jti } });

    return res.json({ ok: true, token, user: { id: user.id, name: user.nombre, email: user.email, role: user.rol } });
  } catch (error) {
    next(error);
  }
});

router.get('/me', authenticate, (req, res) => {
  res.json({ ok: true, user: req.user });
});

router.post('/logout', authenticate, async (req, res, next) => {
  try {
    await query('UPDATE sesiones_jwt SET revocado_en = now() WHERE jti = $1 AND usuario_id = $2 AND revocado_en IS NULL', [req.user.jti, req.user.sub]);
    await recordAudit({ userId: req.user.sub, action: 'logout', entity: 'sesion', details: { jti: req.user.jti } });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default router;

