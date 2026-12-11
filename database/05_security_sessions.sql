CREATE TABLE IF NOT EXISTS sesiones_jwt (
  id BIGSERIAL PRIMARY KEY,
  usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  jti UUID UNIQUE NOT NULL,
  expira_en TIMESTAMPTZ NOT NULL,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  revocado_en TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_sesiones_jwt_active ON sesiones_jwt(jti, revocado_en, expira_en);
