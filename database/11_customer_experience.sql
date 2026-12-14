-- RF-20 y RF-21: consultas y opiniones vinculadas a clientes de la misma empresa.
CREATE TABLE IF NOT EXISTS consultas_clientes (
  id BIGSERIAL PRIMARY KEY,
  empresa_id INT NOT NULL REFERENCES empresas(id),
  cliente_id INT NOT NULL REFERENCES clientes(id),
  asunto VARCHAR(240) NOT NULL,
  prioridad VARCHAR(10) NOT NULL CHECK (prioridad IN ('Alta', 'Media', 'Baja')),
  estado VARCHAR(20) NOT NULL DEFAULT 'Abierta' CHECK (estado IN ('Abierta', 'En seguimiento', 'Resuelta')),
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS opiniones_clientes (
  id BIGSERIAL PRIMARY KEY,
  empresa_id INT NOT NULL REFERENCES empresas(id),
  cliente_id INT NOT NULL REFERENCES clientes(id),
  puntuacion SMALLINT NOT NULL CHECK (puntuacion BETWEEN 1 AND 5),
  comentario VARCHAR(2000) NOT NULL,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_consultas_empresa_fecha ON consultas_clientes(empresa_id, creado_en DESC);
CREATE INDEX IF NOT EXISTS idx_opiniones_empresa_fecha ON opiniones_clientes(empresa_id, creado_en DESC);
