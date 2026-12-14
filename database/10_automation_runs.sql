-- n8n: bitácora mínima y deduplicación de prospectos por empresa.
-- Si existen duplicados previos, resolverlos antes de crear los índices únicos.
CREATE TABLE IF NOT EXISTS automatizacion_ejecuciones (
  id BIGSERIAL PRIMARY KEY,
  empresa_id INT NOT NULL REFERENCES empresas(id),
  flujo_codigo VARCHAR(5) NOT NULL CHECK (flujo_codigo IN ('WF-01', 'WF-02', 'WF-03')),
  clave_externa VARCHAR(120) NOT NULL,
  estado VARCHAR(20) NOT NULL CHECK (estado IN ('pendiente', 'completada', 'duplicada', 'fallida')),
  prospecto_id INT REFERENCES prospectos(id),
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (empresa_id, flujo_codigo, clave_externa)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_prospectos_empresa_email
  ON prospectos (empresa_id, lower(email)) WHERE email IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_prospectos_empresa_telefono
  ON prospectos (empresa_id, telefono) WHERE telefono IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_automatizacion_ejecuciones_empresa_fecha
  ON automatizacion_ejecuciones (empresa_id, creado_en DESC);
