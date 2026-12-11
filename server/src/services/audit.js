import { query } from '../config/db.js';

export async function recordAudit({ userId = null, action, entity, entityId = null, details = {} }) {
  await query('INSERT INTO auditoria_sistema (usuario_id, accion, entidad, entidad_id, detalles) VALUES ($1, $2, $3, $4, $5::jsonb)', [userId, action, entity, entityId, JSON.stringify(details)]);
}
