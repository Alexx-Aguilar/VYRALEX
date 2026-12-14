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
    const claims = jwt.verify(token, getEnv().jwtSecret);
    if (!claims.jti || !claims.sub) {
      return res.status(401).json({ ok: false, code: 'INVALID_TOKEN', message: 'Token de sesión inválido' });
    }
    const session = await query(`SELECT u.id, u.nombre, u.empresa_id, r.nombre AS rol
      FROM sesiones_jwt s JOIN usuarios u ON u.id = s.usuario_id
      JOIN roles r ON r.id = u.rol_id
      WHERE s.jti = $1 AND s.usuario_id = $2 AND s.revocado_en IS NULL
        AND s.expira_en > now() AND u.activo = true`, [claims.jti, claims.sub]);
    if (!session.rowCount) return res.status(401).json({ ok: false, code: 'SESSION_REVOKED', message: 'La sesión ya no está activa' });
    const current = session.rows[0];
    req.user = { sub: current.id, jti: claims.jti, role: current.rol,
      empresaId: current.empresa_id, name: current.nombre };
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

