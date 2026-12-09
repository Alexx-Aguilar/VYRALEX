-- Ventas registradas a partir de una oportunidad ganada.
-- Ejecutar una sola vez conectado a la base vyralex_dev.
CREATE TABLE IF NOT EXISTS ventas (
  id SERIAL PRIMARY KEY,
  empresa_id INT NOT NULL REFERENCES empresas(id),
  oportunidad_id INT UNIQUE NOT NULL REFERENCES oportunidades(id),
  cliente_id INT REFERENCES clientes(id),
  responsable_id INT REFERENCES usuarios(id),
  monto NUMERIC(12,2) NOT NULL CHECK (monto >= 0),
  moneda CHAR(3) NOT NULL CHECK (moneda IN ('CRC', 'USD')),
  tipo_cambio NUMERIC(12,4),
  monto_crc NUMERIC(14,2),
  fecha_venta DATE NOT NULL DEFAULT CURRENT_DATE,
  estado VARCHAR(20) NOT NULL DEFAULT 'confirmada' CHECK (estado IN ('confirmada', 'anulada')),
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ventas_empresa_fecha ON ventas(empresa_id, fecha_venta DESC);
