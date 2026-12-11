CREATE TABLE IF NOT EXISTS consentimientos (
  id BIGSERIAL PRIMARY KEY,
  usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  tipo VARCHAR(40) NOT NULL CHECK (tipo IN ('privacidad', 'terminos', 'marketing')),
  aceptado BOOLEAN NOT NULL,
  version VARCHAR(20) NOT NULL,
  aceptado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (usuario_id, tipo, version)
);

CREATE TABLE IF NOT EXISTS solicitudes_eliminacion_cuenta (
  id BIGSERIAL PRIMARY KEY,
  usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  motivo VARCHAR(500),
  estado VARCHAR(20) NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'confirmada', 'procesada', 'rechazada')),
  solicitada_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  procesada_en TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS auditoria_privacidad (
  id BIGSERIAL PRIMARY KEY,
  usuario_id INT REFERENCES usuarios(id) ON DELETE SET NULL,
  accion VARCHAR(60) NOT NULL,
  entidad VARCHAR(60) NOT NULL,
  entidad_id BIGINT,
  detalles JSONB NOT NULL DEFAULT '{}'::jsonb,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_consentimientos_usuario ON consentimientos(usuario_id, tipo);
CREATE INDEX IF NOT EXISTS idx_eliminacion_estado ON solicitudes_eliminacion_cuenta(estado, solicitada_en);
