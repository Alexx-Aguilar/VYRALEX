-- Ejecutar una vez en vyralex_dev después de 01_schema.sql.
-- Los registros anteriores conservan su estado; las columnas nuevas son opcionales
-- para que puedan revisarse y completarse sin pérdida de datos.
ALTER TABLE campanas ADD COLUMN IF NOT EXISTS objetivo TEXT;
ALTER TABLE campanas ADD COLUMN IF NOT EXISTS audiencia TEXT;
ALTER TABLE campanas ADD COLUMN IF NOT EXISTS kpi_principal VARCHAR(160);
ALTER TABLE campanas ADD COLUMN IF NOT EXISTS formato VARCHAR(160);
ALTER TABLE campanas ADD COLUMN IF NOT EXISTS titular VARCHAR(200);
ALTER TABLE campanas ADD COLUMN IF NOT EXISTS cuerpo TEXT;
ALTER TABLE campanas ADD COLUMN IF NOT EXISTS cta VARCHAR(160);
ALTER TABLE campanas ADD COLUMN IF NOT EXISTS plataforma VARCHAR(160);
ALTER TABLE campanas ADD COLUMN IF NOT EXISTS destino_url VARCHAR(500);
ALTER TABLE campanas ADD COLUMN IF NOT EXISTS aprobado_por INT REFERENCES usuarios(id);
ALTER TABLE campanas ADD COLUMN IF NOT EXISTS aprobado_en TIMESTAMPTZ;
