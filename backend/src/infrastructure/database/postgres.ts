import { Pool } from 'pg';
import { readFile } from 'fs/promises';
import { resolve } from 'path';
import { mobileNumber } from '../../application/validation';
import { createPasswordHash, hashPassword } from '../../application/auth/password';
import { applySchema } from './migrate';
import type { Database, QueryExecutor } from '../../domain/ports/Database';
export type { Database } from '../../domain/ports/Database';

function databaseSslConfig() {
  const mode = (process.env.DATABASE_SSL || '').toLowerCase();
  if (!mode || mode === 'false' || mode === 'disable' || mode === '0') return undefined;
  return { rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== 'false' };
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: databaseSslConfig(),
  max: Math.max(2, Number(process.env.DATABASE_POOL_MAX || 20)),
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
  statement_timeout: 30_000,
});

pool.on('error', error => {
  console.error('Unexpected PostgreSQL pool error:', error.message);
});

export const query = (text: string, params?: any[]) => pool.query(text, params);

export async function transaction<T>(work: (client: QueryExecutor) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query("SET LOCAL lock_timeout = '5s'");
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { client.release(); }
}

export const database: Database = { query, transaction };

export async function initDb(): Promise<void> {
  const seeds = await readFile(resolve(__dirname, 'init.sql'), 'utf8');
  await transaction(async client => {
    await client.query("SELECT pg_advisory_xact_lock(hashtext('watch-shop-schema'))");
    await applySchema(client);
    if (process.env.SEED_CATALOG === 'true') await client.query(seeds);
    const admins = (process.env.ADMIN_MOBILES ?? (process.env.NODE_ENV === 'production' ? '' : '09123456789'))
      .split(',').map(m => m.trim()).filter(Boolean).map(mobileNumber);
    const adminPassword = (process.env.ADMIN_PASSWORD ?? '').trim();
    const production = process.env.NODE_ENV === 'production';
    if (adminPassword.length >= 12) {
      // ADMIN_PASSWORD is the source of truth for owner accounts. Rotate the stored hash and
      // invalidate that administrator's sessions only when the configured password changes.
      for (const mobile of admins) {
        const existing = await client.query('SELECT id, password_hash, password_salt FROM users WHERE mobile=$1', [mobile]);
        const row = existing.rows[0];
        const unchanged = row?.password_hash && row.password_salt && hashPassword(adminPassword, row.password_salt) === row.password_hash;
        if (unchanged) {
          await client.query("UPDATE users SET role='admin' WHERE mobile=$1", [mobile]);
          continue;
        }
        const { hash, salt } = createPasswordHash(adminPassword);
        await client.query(
          `INSERT INTO users(mobile, role, password_hash, password_salt) VALUES($1, 'admin', $2, $3)
           ON CONFLICT (mobile) DO UPDATE SET role='admin', password_hash=$2, password_salt=$3`,
          [mobile, hash, salt]
        );
        if (row && production) {
          await client.query('DELETE FROM sessions WHERE user_id=$1', [row.id]);
        }
      }
    } else if (production) {
      console.warn('ADMIN_PASSWORD is missing or shorter than 12 characters; administrator password login is disabled.');
    }
    // Revoke the previously hardcoded administrator (09123456789) unless this deployment
    // re-provisioned it above from ADMIN_PASSWORD. Its password was published in source once.
    if (production && !(adminPassword.length >= 12 && admins.includes('09123456789'))) {
      const legacy = await client.query("SELECT id FROM users WHERE mobile='09123456789' AND role='admin'");
      for (const row of legacy.rows) {
        await client.query('DELETE FROM sessions WHERE user_id=$1', [row.id]);
        await client.query("UPDATE users SET role='user', password_hash=NULL, password_salt=NULL WHERE id=$1", [row.id]);
      }
    }
  });
}
