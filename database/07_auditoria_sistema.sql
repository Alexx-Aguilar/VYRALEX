CREATE TABLE IF NOT EXISTS auditoria_sistema (
  id BIGSERIAL PRIMARY KEY,
  usuario_id INT REFERENCES usuarios(id) ON DELETE SET NULL,
  accion VARCHAR(60) NOT NULL,
  entidad VARCHAR(60) NOT NULL,
  entidad_id BIGINT,
  detalles JSONB NOT NULL DEFAULT '{}'::jsonb,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_auditoria_sistema_usuario_fecha ON auditoria_sistema(usuario_id, creado_en DESC);
CREATE INDEX IF NOT EXISTS idx_auditoria_sistema_accion_fecha ON auditoria_sistema(accion, creado_en DESC);
