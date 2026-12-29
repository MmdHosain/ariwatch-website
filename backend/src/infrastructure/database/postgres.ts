import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { mobileNumber } from '../../application/validation';
import { createPasswordHash, hashPassword } from '../../application/auth/password';
import { seedEditorialBlog } from './editorial/seedEditorialBlog';
import type { Database } from '../../domain/ports/Database';
export type { Database, DbClient, PrismaDb, PrismaTx } from '../../domain/ports/Database';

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

const adapter = new PrismaPg(pool);
export const prisma = new PrismaClient({ adapter });
export const database: Database = prisma;

export async function disconnectDb(): Promise<void> {
  await prisma.$disconnect();
  await pool.end();
}

export async function initDb(): Promise<void> {
  await prisma.$transaction(async tx => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('watch-shop-schema'))`;
    await tx.storeSettings.upsert({ where: { id: true }, create: { id: true }, update: {} });
    const admins = (process.env.ADMIN_MOBILES ?? (process.env.NODE_ENV === 'production' ? '' : '09123456789'))
      .split(',').map(m => m.trim()).filter(Boolean).map(mobileNumber);
    const adminPassword = (process.env.ADMIN_PASSWORD ?? '').trim();
    const production = process.env.NODE_ENV === 'production';
    if (adminPassword.length >= 12) {
      // ADMIN_PASSWORD is the source of truth for owner accounts. Rotate the stored hash and
      // invalidate that administrator's sessions only when the configured password changes.
      for (const mobile of admins) {
        const row = await tx.user.findUnique({
          where: { mobile },
          select: { id: true, passwordHash: true, passwordSalt: true },
        });
        const unchanged = row?.passwordHash && row.passwordSalt && hashPassword(adminPassword, row.passwordSalt) === row.passwordHash;
        if (unchanged) {
          await tx.user.update({ where: { mobile }, data: { role: 'admin' } });
          continue;
        }
        const { hash, salt } = createPasswordHash(adminPassword);
        await tx.user.upsert({
          where: { mobile },
          create: { mobile, role: 'admin', passwordHash: hash, passwordSalt: salt },
          update: { role: 'admin', passwordHash: hash, passwordSalt: salt },
        });
        if (row && production) {
          await tx.session.deleteMany({ where: { userId: row.id } });
        }
      }
    } else if (production) {
      console.warn('ADMIN_PASSWORD is missing or shorter than 12 characters; administrator password login is disabled.');
    }
    // Revoke the previously hardcoded administrator (09123456789) unless this deployment
    // re-provisioned it above from ADMIN_PASSWORD. Its password was published in source once.
    if (production && !(adminPassword.length >= 12 && admins.includes('09123456789'))) {
      const legacy = await tx.user.findMany({ where: { mobile: '09123456789', role: 'admin' }, select: { id: true } });
      for (const row of legacy) {
        await tx.session.deleteMany({ where: { userId: row.id } });
        await tx.user.update({ where: { id: row.id }, data: { role: 'user', passwordHash: null, passwordSalt: null } });
      }
    }
    await seedEditorialBlog(tx);
  });
}
