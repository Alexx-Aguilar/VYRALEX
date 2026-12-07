import jwt from 'jsonwebtoken';
import { getEnv } from '../config/env.js';

export function authenticate(req, res, next) {
  const header = req.get('authorization') || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ ok: false, code: 'UNAUTHORIZED', message: 'Token requerido' });
  }

  try {
    req.user = jwt.verify(token, getEnv().jwtSecret);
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

