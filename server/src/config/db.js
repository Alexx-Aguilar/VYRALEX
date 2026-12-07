import pg from 'pg';
import { getEnv } from './env.js';

const { Pool } = pg;
let pool;

export function getPool() {
  if (!pool) {
    pool = new Pool({ connectionString: getEnv().databaseUrl });
  }
  return pool;
}

export async function query(text, params) {
  return getPool().query(text, params);
}

export async function closePool() {
  if (pool) await pool.end();
  pool = undefined;
}

