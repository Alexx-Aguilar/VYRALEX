import { readFile } from 'node:fs/promises';
import pg from 'pg';

const name = process.argv[2];
if (!/^\d{2}_[a-z0-9_]+\.sql$/.test(name || '')) {
  throw new Error('Indica el nombre de una migración SQL de database/.');
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL no está configurada.');
const target = new URL(databaseUrl);
if (target.pathname !== '/vyralex_dev' || !['localhost', '127.0.0.1'].includes(target.hostname)) {
  throw new Error('Este comando solo admite la base local vyralex_dev.');
}

const sql = await readFile(new URL(name, import.meta.url), 'utf8');
const client = new pg.Client({ connectionString: databaseUrl });
try {
  await client.connect();
  await client.query('BEGIN');
  await client.query(sql);
  await client.query('COMMIT');
  console.log(`Migración ${name} aplicada en vyralex_dev.`);
} catch (error) {
  await client.query('ROLLBACK').catch(() => {});
  throw error;
} finally {
  await client.end().catch(() => {});
}
