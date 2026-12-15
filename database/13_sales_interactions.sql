-- RF-18: persistent calls, emails and meetings linked to a client or opportunity.
CREATE TABLE IF NOT EXISTS interacciones (
  id BIGSERIAL PRIMARY KEY,
  empresa_id INT NOT NULL REFERENCES empresas(id),
  oportunidad_id INT REFERENCES oportunidades(id),
  cliente_id INT REFERENCES clientes(id),
  usuario_id INT NOT NULL REFERENCES usuarios(id),
  tipo VARCHAR(12) NOT NULL CHECK (tipo IN ('llamada', 'correo', 'reunion')),
  detalle VARCHAR(2000) NOT NULL,
  realizada_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  actualizada_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((oportunidad_id IS NOT NULL) <> (cliente_id IS NOT NULL))
);

CREATE INDEX IF NOT EXISTS idx_interacciones_empresa_fecha ON interacciones(empresa_id, realizada_en DESC);
CREATE INDEX IF NOT EXISTS idx_interacciones_oportunidad ON interacciones(oportunidad_id);
CREATE INDEX IF NOT EXISTS idx_interacciones_cliente ON interacciones(cliente_id);
