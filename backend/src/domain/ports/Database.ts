import type { Prisma, PrismaClient } from '@prisma/client';

export type PrismaTx = Prisma.TransactionClient;
export type PrismaDb = PrismaClient;
export type DbClient = PrismaDb | PrismaTx;
export type Database = PrismaDb;

export function isRootClient(db: DbClient): db is PrismaDb {
  return typeof (db as PrismaDb).$transaction === 'function';
}

export async function withTransaction<T>(
  db: DbClient,
  work: (tx: PrismaTx) => Promise<T>,
  options?: { timeout?: number; maxWait?: number }
): Promise<T> {
  if (isRootClient(db)) {
    return db.$transaction(work, options);
  }
  return work(db);
}
