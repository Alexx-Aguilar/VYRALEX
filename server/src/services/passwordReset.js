import { createHash, randomBytes } from 'node:crypto';
import { query } from '../config/db.js';

export class PasswordResetConfigurationError extends Error {
  constructor() {
    super('La recuperación de contraseña requiere configurar PASSWORD_RESET_WEBHOOK_URL o PASSWORD_RESET_DEV_MODE=true.');
    this.code = 'PASSWORD_RESET_NOT_CONFIGURED';
  }
}

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

export async function createPasswordReset(email) {
  const webhook = process.env.PASSWORD_RESET_WEBHOOK_URL;
  const developmentMode = process.env.PASSWORD_RESET_DEV_MODE === 'true';
  if (!webhook && !developmentMode) throw new PasswordResetConfigurationError();

  const userResult = await query('SELECT id, email FROM usuarios WHERE lower(email) = lower($1) AND activo = true', [email]);
  const user = userResult.rows[0];
  if (!user) return { delivered: false, generic: true };

  const token = randomBytes(32).toString('hex');
  const tokenHash = hashToken(token);
  await query('UPDATE tokens_recuperacion_password SET usado_en = now() WHERE usuario_id = $1 AND usado_en IS NULL', [user.id]);
  await query('INSERT INTO tokens_recuperacion_password (usuario_id, token_hash, expira_en) VALUES ($1, $2, now() + interval \'30 minutes\')', [user.id, tokenHash]);

  if (webhook) {
    const response = await fetch(webhook, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: user.email, token, expiresInMinutes: 30 }), signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error(`El proveedor de recuperación respondió con HTTP ${response.status}`);
    return { delivered: true, generic: true };
  }
  return { delivered: false, generic: true, developmentToken: token };
}

export async function confirmPasswordReset(token, password) {
  const result = await query(`WITH candidate AS (
      SELECT usuario_id FROM tokens_recuperacion_password
      WHERE token_hash = $1 AND usado_en IS NULL AND expira_en > now()
      LIMIT 1
    ), updated_user AS (
      UPDATE usuarios u SET password_hash = $2 FROM candidate c WHERE u.id = c.usuario_id RETURNING u.id
    )
    UPDATE tokens_recuperacion_password t SET usado_en = now()
    FROM candidate c WHERE t.usuario_id = c.usuario_id AND t.token_hash = $1
    RETURNING c.usuario_id`, [hashToken(token), password]);
  if (!result.rowCount) return false;
  await query('UPDATE sesiones_jwt SET revocado_en = now() WHERE usuario_id = $1 AND revocado_en IS NULL', [result.rows[0].usuario_id]);
  return true;
}
