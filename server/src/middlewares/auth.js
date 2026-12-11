import jwt from 'jsonwebtoken';
import { getEnv } from '../config/env.js';
import { query } from '../config/db.js';

export async function authenticate(req, res, next) {
  const header = req.get('authorization') || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ ok: false, code: 'UNAUTHORIZED', message: 'Token requerido' });
  }

  try {
    req.user = jwt.verify(token, getEnv().jwtSecret);
    if (req.user.jti) {
      const session = await query(`SELECT s.id
        FROM sesiones_jwt s JOIN usuarios u ON u.id = s.usuario_id
        WHERE s.jti = $1 AND s.usuario_id = $2 AND s.revocado_en IS NULL
          AND s.expira_en > now() AND u.activo = true`, [req.user.jti, req.user.sub]);
      if (!session.rowCount) return res.status(401).json({ ok: false, code: 'SESSION_REVOKED', message: 'La sesión ya no está activa' });
    }
    next();
  } catch {
    return res.status(401).json({ ok: false, code: 'INVALID_TOKEN', message: 'Token inválido o vencido' });
  }
}

export function allowRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ ok: false, code: 'FORBIDDEN', message: 'Permisos insuficientes' });
    }
    next();
  };
}

