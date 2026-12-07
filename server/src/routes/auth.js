import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { getEnv } from '../config/env.js';
import { query } from '../config/db.js';
import { authenticate } from '../middlewares/auth.js';

const router = Router();
const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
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
    const token = jwt.sign(
      { sub: user.id, role: user.rol, empresaId: user.empresa_id, name: user.nombre },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn }
    );

    return res.json({ ok: true, token, user: { id: user.id, name: user.nombre, email: user.email, role: user.rol } });
  } catch (error) {
    next(error);
  }
});

router.get('/me', authenticate, (req, res) => {
  res.json({ ok: true, user: req.user });
});

export default router;

