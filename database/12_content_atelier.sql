-- RF-12 / RF-13: ideas, drafts and scheduled editorial content.
CREATE TABLE IF NOT EXISTS contenidos (
  id BIGSERIAL PRIMARY KEY,
  empresa_id INT NOT NULL REFERENCES empresas(id),
  campana_id INT REFERENCES campanas(id),
  autor_id INT NOT NULL REFERENCES usuarios(id),
  titulo VARCHAR(150) NOT NULL,
  cuerpo TEXT,
  formato VARCHAR(80),
  estado VARCHAR(20) NOT NULL DEFAULT 'idea' CHECK (estado IN ('idea', 'borrador', 'programado')),
  fecha_planificada DATE,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (estado <> 'programado' OR fecha_planificada IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_contenidos_empresa_fecha ON contenidos(empresa_id, fecha_planificada, id);
