import dotenv from 'dotenv';
import pg from 'pg';

dotenv.config({ path: new URL('../.env', import.meta.url) });

const required = [
  'empresas', 'roles', 'usuarios', 'canales_marketing', 'campanas',
  'prospectos', 'clientes', 'etapas_comerciales', 'oportunidades',
  'ejecuciones_agentes_ia', 'ventas', 'sesiones_jwt', 'consentimientos',
  'solicitudes_eliminacion_cuenta', 'auditoria_privacidad',
  'auditoria_sistema', 'tokens_recuperacion_password',
  'automatizacion_ejecuciones', 'consultas_clientes', 'opiniones_clientes',
  'contenidos', 'interacciones'
];

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL no está configurada en el archivo .env privado.');
  process.exitCode = 1;
} else {
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  try {
    await client.connect();
    const result = await client.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'"
    );
    const existing = new Set(result.rows.map((row) => row.table_name));
    const missing = required.filter((name) => !existing.has(name));
    console.log(`Tablas requeridas: ${required.length}; presentes: ${required.length - missing.length}.`);
    if (missing.length) {
      console.error(`Faltan tablas: ${missing.join(', ')}`);
      process.exitCode = 1;
    } else {
      console.log('Esquema básico de VYRALEX presente.');
    }
  } catch (error) {
    console.error(`No se pudo comprobar PostgreSQL (${error.code || 'ERROR_CONEXION'}).`);
    process.exitCode = 1;
  } finally {
    await client.end().catch(() => {});
  }
}
