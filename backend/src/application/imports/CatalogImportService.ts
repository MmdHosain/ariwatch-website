import { randomUUID } from 'crypto';
import { mkdir, unlink, writeFile } from 'fs/promises';
import { resolve, join } from 'path';
import type { Prisma } from '@prisma/client';
import { withTransaction, type DbClient } from '../../domain/ports/Database';
import type { CatalogRepositoryFactory } from '../../domain/ports/CatalogRepositoryFactory';
import { Watch } from '../../domain/entities/Watch';
import { HttpError } from '../errors';
import { CatalogRow, readCatalogRows } from './catalogRows';
import { imageExtension, safeArchive } from './safeArchive';

export class CatalogImportService {
  constructor(private db: DbClient, private catalog: CatalogRepositoryFactory, private mediaDirectory: string, private mediaBaseUrl = '/media/catalog') {}

  async preview(userId: string, workbook: Buffer, imagesZip?: Buffer) {
    const entries = imagesZip ? safeArchive(imagesZip, 'images') : {};
    const images = Object.fromEntries(Object.entries(entries).map(([name, bytes]) => [name, { ext: imageExtension(name, bytes), data: bytes.toString('base64') }]));
    const parsed = await readCatalogRows(workbook, Object.keys(images));
    const parsedSkus = parsed.rows.map(row => row.sku);
    const existing = parsedSkus.length
      ? await this.db.watch.findMany({ where: { sku: { in: parsedSkus } }, select: { sku: true } })
      : [];
    const skus = new Set(existing.map(row => row.sku));
    const id = randomUUID();
    const expiresAt = new Date(Date.now() + 20 * 60000);
    await this.db.catalogImport.deleteMany({ where: { expiresAt: { lt: new Date() } } });
    await this.db.catalogImport.create({
      data: {
        id,
        userId,
        rows: parsed.rows as unknown as Prisma.InputJsonValue,
        images: images as unknown as Prisma.InputJsonValue,
        errors: parsed.errors as unknown as Prisma.InputJsonValue,
        expiresAt,
      },
    });
    return {
      id,
      expiresAt: expiresAt.toISOString(),
      rows: parsed.rows.map(row => ({ ...row, action: skus.has(row.sku) ? 'update' : 'create' })),
      errors: parsed.errors,
      canConfirm: !parsed.errors.length,
      createCount: parsed.rows.filter(row => !skus.has(row.sku)).length,
      updateCount: parsed.rows.filter(row => skus.has(row.sku)).length,
    };
  }

  async confirm(userId: string, id: string) {
    const written: string[] = [];
    try {
      return await withTransaction(this.db, async tx => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('catalog:bulk'))`;
        const selected = await tx.$queryRaw<any[]>`SELECT * FROM catalog_imports WHERE id=${id}::uuid AND user_id=${userId}::uuid FOR UPDATE`;
        const batch = selected[0];
        if (!batch) throw new HttpError(404, 'Import preview not found');
        if (batch.confirmed_at) return batch.result;
        if (new Date(batch.expires_at).getTime() < Date.now()) throw new HttpError(410, 'Import preview expired; upload again');
        if (batch.errors.length) throw new HttpError(409, 'Fix all preview errors before confirming');
        const rows: CatalogRow[] = batch.rows;
        const skus = rows.map(row => row.sku);
        if (skus.length) {
          await tx.$queryRaw`SELECT id FROM watches WHERE sku=ANY(${skus}::text[]) ORDER BY id FOR UPDATE`;
        }
        await mkdir(resolve(this.mediaDirectory), { recursive: true });
        const urls: Record<string, string> = Object.create(null);
        for (const [name, image] of Object.entries(batch.images) as [string, { ext: string; data: string }][]) {
          const filename = `${randomUUID()}.${image.ext}`;
          const path = join(resolve(this.mediaDirectory), filename);
          await writeFile(path, Buffer.from(image.data, 'base64'), { flag: 'wx' });
          written.push(path);
          urls[name] = `${this.mediaBaseUrl.replace(/\/$/, '')}/${filename}`;
        }
        let created = 0, updated = 0;
        const repository = this.catalog(tx);
        for (const row of rows) {
          const current = await tx.watch.findFirst({ where: { sku: row.sku }, select: { id: true } });
          const data = { ...row, imageUrl: urls[row.imageFilename] || row.imageUrl };
          if (current) { await repository.update(current.id, data); updated++; }
          else { await repository.create({ ...data, status: 'published', variants: [] } as Omit<Watch, 'id'>); created++; }
        }
        const result = { imported: rows.length, created, updated };
        await tx.catalogImport.update({
          where: { id },
          data: { result: result as Prisma.InputJsonValue, confirmedAt: new Date(), images: {} },
        });
        return result;
      }, { timeout: 15_000 });
    } catch (error) {
      await Promise.all(written.map(path => unlink(path).catch(() => {})));
      throw error;
    }
  }
}
