import { withTransaction, type DbClient } from '../../domain/ports/Database';
import { CatalogPublication } from '../../domain/integrations/IntegrationPorts';
import { object, uuid } from '../validation';
import { HttpError } from '../errors';
import { timedPrice } from '../../domain/catalog/pricing';

function isUniqueError(error: any): boolean {
  return error?.code === 'P2002' || error?.code === '23505' || error?.cause?.code === '23505';
}

export class MarketplaceMappings {
  constructor(private db: DbClient) {}

  async list() {
    const rows = await this.db.marketplaceMapping.findMany({
      include: { watch: { select: { name: true } }, variant: { select: { label: true } } },
      orderBy: { watch: { name: 'asc' } },
    });
    return rows.map(row => ({
      id: row.id, watchId: row.watchId, variantId: row.variantId,
      externalId: Number(row.externalId), name: row.watch.name, label: row.variant?.label ?? null,
    }));
  }

  async save(raw: unknown) {
    const body = object(raw);
    const watchId = uuid(body.watchId);
    const variantId = body.variantId ? uuid(body.variantId) : null;
    if (!Number.isSafeInteger(body.externalId) || Number(body.externalId) <= 0) throw new HttpError(400, 'A valid Basalam product ID is required');
    const externalId = BigInt(Number(body.externalId));
    return withTransaction(this.db, async tx => {
      const watch = await tx.$queryRaw<{ category: string; status: string; price: unknown }[]>`SELECT category, status, price FROM watches WHERE id=${watchId}::uuid FOR SHARE`;
      if (!watch.length || watch[0].category === 'custom' || watch[0].status !== 'published' || watch[0].price === null) throw new HttpError(404, 'A sellable watch is required');
      const variants = await tx.watchVariant.findMany({ where: { watchId }, select: { id: true } });
      if (variantId ? !variants.some(row => row.id === variantId) : variants.length > 0) throw new HttpError(400, 'Choose the matching product variant');
      const existing = await tx.marketplaceMapping.findFirst({ where: { watchId, variantId }, select: { id: true } });
      try {
        if (existing) await tx.marketplaceMapping.update({ where: { id: existing.id }, data: { externalId } });
        else await tx.marketplaceMapping.create({ data: { watchId, variantId, externalId } });
      } catch (error: any) {
        if (isUniqueError(error)) throw new HttpError(409, 'This Basalam product is already mapped');
        throw error;
      }
    });
  }

  async remove(rawId: unknown) {
    await this.db.marketplaceMapping.deleteMany({ where: { id: uuid(rawId) } });
  }

  async publications(): Promise<CatalogPublication[]> {
    const rows = await this.db.marketplaceMapping.findMany({
      where: { watch: { status: 'published', category: { not: 'custom' }, price: { not: null } } },
      include: { watch: true, variant: true },
    });
    return rows.map(row => {
      const basePrice = Number(row.watch.price ?? row.variant?.price ?? 0);
      const price = Number(row.variant?.price ?? basePrice);
      return {
        watchId: row.watchId,
        variantId: row.variantId,
        externalId: Number(row.externalId),
        priceToman: timedPrice(
          basePrice,
          price,
          row.watch.salePrice === null ? null : Number(row.watch.salePrice),
          row.watch.saleStartsAt,
          row.watch.saleEndsAt
        ),
        stock: Number(row.variant?.stockQuantity ?? row.watch.stockQuantity),
      };
    });
  }
}
