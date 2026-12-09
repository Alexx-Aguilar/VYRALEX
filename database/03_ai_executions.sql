CREATE TABLE IF NOT EXISTS ejecuciones_agentes_ia (
  id SERIAL PRIMARY KEY,
  agente_codigo VARCHAR(6) NOT NULL CHECK (agente_codigo IN ('AG-01', 'AG-02', 'AG-03', 'AG-04', 'AG-05', 'AG-06', 'AG-07', 'AG-08')),
  usuario_id INT NOT NULL REFERENCES usuarios(id),
  entrada_resumida TEXT NOT NULL,
  salida_json JSONB,
  estado VARCHAR(20) NOT NULL DEFAULT 'procesando' CHECK (estado IN ('procesando', 'borrador', 'aprobada', 'editada', 'descartada', 'error')),
  duracion_ms INT CHECK (duracion_ms IS NULL OR duracion_ms >= 0),
  tokens INT CHECK (tokens IS NULL OR tokens >= 0),
  error_mensaje TEXT,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  revisado_en TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_ejecuciones_agentes_usuario ON ejecuciones_agentes_ia(usuario_id, creado_en DESC);
CREATE INDEX IF NOT EXISTS idx_ejecuciones_agentes_estado ON ejecuciones_agentes_ia(estado, creado_en DESC);
