import 'dotenv/config';
import pg from 'pg';

const pool = process.env.DATABASE_URL ? new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 1,
  connectionTimeoutMillis: 5000,
  idleTimeoutMillis: 10000,
}) : null;

pool?.on('error', (error) => console.error('Database pool:', error.code || 'connection error'));

export async function sql(strings, ...values) {
  if (!pool) throw new Error('DATABASE_URL is missing');
  const query = strings.reduce((text, part, index) => text + (index ? '$' + index : '') + part, '');
  const { rows } = await pool.query(query, values);
  return rows;
}

export async function transaction(run) {
  if (!pool) throw new Error('DATABASE_URL is missing');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await run(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
