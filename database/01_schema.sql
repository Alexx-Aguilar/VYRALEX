CREATE TABLE IF NOT EXISTS empresas (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(150) NOT NULL,
  creada_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(30) UNIQUE NOT NULL CHECK (nombre IN ('Administrador', 'Marketing', 'Ventas', 'Gerencia'))
);

CREATE TABLE IF NOT EXISTS usuarios (
  id SERIAL PRIMARY KEY,
  empresa_id INT NOT NULL REFERENCES empresas(id),
  nombre VARCHAR(120) NOT NULL,
  email VARCHAR(160) UNIQUE NOT NULL,
  password_hash VARCHAR(100) NOT NULL,
  rol_id INT NOT NULL REFERENCES roles(id),
  activo BOOLEAN NOT NULL DEFAULT true,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS canales_marketing (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(80) UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS campanas (
  id SERIAL PRIMARY KEY,
  empresa_id INT NOT NULL REFERENCES empresas(id),
  canal_id INT NOT NULL REFERENCES canales_marketing(id),
  nombre VARCHAR(150) NOT NULL,
  presupuesto NUMERIC(12,2) NOT NULL CHECK (presupuesto >= 0),
  moneda CHAR(3) NOT NULL CHECK (moneda IN ('CRC', 'USD')),
  estado VARCHAR(20) NOT NULL DEFAULT 'borrador' CHECK (estado IN ('borrador', 'activa', 'pausada', 'cerrada')),
  fecha_inicio DATE,
  fecha_fin DATE,
  CHECK (fecha_fin IS NULL OR fecha_inicio IS NULL OR fecha_fin >= fecha_inicio)
);

CREATE TABLE IF NOT EXISTS prospectos (
  id SERIAL PRIMARY KEY,
  empresa_id INT NOT NULL REFERENCES empresas(id),
  campana_id INT REFERENCES campanas(id),
  nombre VARCHAR(150) NOT NULL,
  email VARCHAR(160),
  telefono VARCHAR(40),
  estado VARCHAR(20) NOT NULL DEFAULT 'nuevo' CHECK (estado IN ('nuevo', 'contactado', 'descartado')),
  CHECK (email IS NOT NULL OR telefono IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS clientes (
  id SERIAL PRIMARY KEY,
  empresa_id INT NOT NULL REFERENCES empresas(id),
  prospecto_id INT UNIQUE REFERENCES prospectos(id),
  nombre VARCHAR(150) NOT NULL,
  email VARCHAR(160),
  telefono VARCHAR(40)
);

CREATE TABLE IF NOT EXISTS etapas_comerciales (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(60) UNIQUE NOT NULL,
  orden INT UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS oportunidades (
  id SERIAL PRIMARY KEY,
  empresa_id INT NOT NULL REFERENCES empresas(id),
  prospecto_id INT REFERENCES prospectos(id),
  cliente_id INT REFERENCES clientes(id),
  etapa_id INT NOT NULL REFERENCES etapas_comerciales(id),
  responsable_id INT REFERENCES usuarios(id),
  monto_estimado NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (monto_estimado >= 0),
  proximo_seguimiento DATE,
  CHECK (prospecto_id IS NOT NULL OR cliente_id IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_prospectos_campana_estado ON prospectos(campana_id, estado);
CREATE INDEX IF NOT EXISTS idx_oportunidades_etapa ON oportunidades(etapa_id, proximo_seguimiento);

