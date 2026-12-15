import { WatchRepository, WatchQueryOptions } from '../../domain/repositories/WatchRepository';
import { Watch, WatchVariant } from '../../domain/entities/Watch';
import { DbClient, withTransaction } from '../../domain/ports/Database';
import { database } from '../database/postgres';
import { watchData } from '../../application/catalog/watchValidation';
import { enqueueRestockAlerts } from '../../application/catalog/restock';
import { HttpError } from '../../application/errors';

function isUniqueError(error: any): boolean {
  return error?.code === 'P2002' || error?.code === '23505' || error?.cause?.code === '23505';
}

export class PostgresWatchRepository implements WatchRepository {
  constructor(private db: DbClient = database) {}

  private async write<T>(work: (tx: DbClient) => Promise<T>): Promise<T> {
    try { return await withTransaction(this.db, work); }
    catch (error: any) { if (isUniqueError(error)) throw new HttpError(409, 'This SKU is already in use'); throw error; }
  }

  async findAll(options?: WatchQueryOptions): Promise<Watch[]> {
    const rows = await this.db.watch.findMany({
      where: options?.includeDrafts ? undefined : { status: 'published' },
      orderBy: { name: 'asc' },
      include: { variants: { orderBy: [{ label: 'asc' }, { id: 'asc' }] } },
    });
    return rows.map(row => this.map(row));
  }

  async findById(id: string, options?: WatchQueryOptions): Promise<Watch | null> {
    const row = await this.db.watch.findUnique({
      where: { id },
      include: { variants: { orderBy: [{ label: 'asc' }, { id: 'asc' }] } },
    });
    if (!row || (!options?.includeDrafts && row.status !== 'published')) return null;
    return this.map(row);
  }

  async create(input: Omit<Watch, 'id'>): Promise<Watch> {
    const data = watchData(input);
    return this.write(async tx => {
      const created = await tx.watch.create({ data: this.watchFields(data), select: { id: true } });
      await this.saveVariants(tx, created.id, data.variants);
      return (await new PostgresWatchRepository(tx).findById(created.id, { includeDrafts: true }))!;
    });
  }

  async update(id: string, input: Partial<Omit<Watch, 'id'>>): Promise<Watch | null> {
    return this.write(async tx => {
      const locked = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM watches WHERE id=${id}::uuid FOR UPDATE`;
      if (!locked.length) return null;
      await tx.$queryRaw`SELECT id FROM watch_variants WHERE watch_id=${id}::uuid ORDER BY id FOR UPDATE`;
      const repository = new PostgresWatchRepository(tx);
      const before = (await repository.findById(id, { includeDrafts: true }))!;
      const data = watchData({ ...before, ...input });
      await tx.watch.update({ where: { id }, data: this.watchFields(data) });
      await this.saveVariants(tx, id, data.variants);
      const after = (await repository.findById(id, { includeDrafts: true }))!;
      await enqueueRestockAlerts(tx, before, after);
      return after;
    });
  }

  async delete(id: string): Promise<boolean> {
    return this.write(async tx => {
      await tx.$queryRaw`SELECT id FROM watches WHERE id=${id}::uuid FOR UPDATE`;
      const statuses = ['pending_payment', 'paid', 'confirmed'];
      const needle = JSON.stringify([{ watchId: id }]);
      const active = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM orders WHERE status = ANY(${statuses}::text[]) AND items @> ${needle}::jsonb LIMIT 1`;
      if (active.length) throw new HttpError(409, 'This product is part of an active order and cannot be deleted');
      const deleted = await tx.watch.deleteMany({ where: { id } });
      return deleted.count > 0;
    });
  }

  private watchFields(data: Record<string, any>) {
    return {
      name: data.name,
      description: data.description,
      price: data.price,
      imageUrl: data.imageUrl,
      category: data.category,
      status: data.status,
      stockQuantity: data.stockQuantity,
      salePrice: data.salePrice,
      saleStartsAt: data.saleStartsAt ? new Date(data.saleStartsAt) : null,
      saleEndsAt: data.saleEndsAt ? new Date(data.saleEndsAt) : null,
      sku: data.sku,
      features: data.features,
      metaTitle: data.metaTitle,
      metaDescription: data.metaDescription,
    };
  }

  private async saveVariants(tx: DbClient, watchId: string, variants: WatchVariant[]) {
    const keepIds = variants.map(item => item.id);
    const removed = await tx.watchVariant.findMany({
      where: { watchId, ...(keepIds.length ? { id: { notIn: keepIds } } : {}) },
      select: { id: true },
    });
    const statuses = ['pending_payment', 'paid', 'confirmed'];
    for (const row of removed) {
      const needle = JSON.stringify([{ watchId, variantId: row.id }]);
      const active = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM orders WHERE status = ANY(${statuses}::text[]) AND items @> ${needle}::jsonb LIMIT 1`;
      if (active.length) throw new HttpError(409, 'A removed variant is part of an active order');
    }
    await tx.watchVariant.deleteMany({
      where: { watchId, ...(keepIds.length ? { id: { notIn: keepIds } } : {}) },
    });
    for (const variant of variants) {
      const existing = await tx.watchVariant.findUnique({ where: { id: variant.id }, select: { watchId: true } });
      if (existing && existing.watchId !== watchId) throw new HttpError(400, 'A variant belongs to another product');
      await tx.watchVariant.upsert({
        where: { id: variant.id },
        create: {
          id: variant.id, watchId, sku: variant.sku, label: variant.label,
          color: variant.color || null, price: variant.price, stockQuantity: variant.stockQuantity,
        },
        update: {
          sku: variant.sku, label: variant.label, color: variant.color || null,
          price: variant.price, stockQuantity: variant.stockQuantity,
        },
      });
    }
  }

  private map(row: any): Watch {
    return new Watch(
      row.id,
      row.name,
      row.description,
      row.price === null || row.price === undefined ? null : Number(row.price),
      row.imageUrl || '',
      row.category || 'original',
      Number(row.stockQuantity ?? 20),
      (row.variants || []).map((item: any) => ({
        id: item.id,
        sku: item.sku,
        label: item.label,
        ...(item.color ? { color: item.color } : {}),
        price: Number(item.price),
        stockQuantity: Number(item.stockQuantity),
      })),
      row.salePrice === null || row.salePrice === undefined ? null : Number(row.salePrice),
      row.saleStartsAt ? new Date(row.saleStartsAt).toISOString() : null,
      row.saleEndsAt ? new Date(row.saleEndsAt).toISOString() : null,
      row.sku || null,
      row.features || '',
      row.metaTitle || '',
      row.metaDescription || '',
      row.status === 'draft' ? 'draft' : 'published'
    );
  }
}
