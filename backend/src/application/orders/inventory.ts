import type { DbClient } from '../../domain/ports/Database';
import { HttpError } from '../errors';
import { OrderItem } from './types';
import { enqueueRestockAlerts } from '../catalog/restock';
import { CatalogRepositoryFactory } from './catalogPort';

export async function reserveInventory(client: DbClient, items: OrderItem[]): Promise<void> {
  for (const item of items) {
    const updated = item.variantId
      ? await client.watchVariant.updateMany({
          where: { id: item.variantId, watchId: item.watchId, stockQuantity: { gte: item.quantity } },
          data: { stockQuantity: { decrement: item.quantity } },
        })
      : await client.watch.updateMany({
          where: { id: item.watchId, stockQuantity: { gte: item.quantity } },
          data: { stockQuantity: { decrement: item.quantity } },
        });
    if (!updated.count) throw new HttpError(409, 'There is not enough stock for an item in your cart');
  }
}

export async function releaseInventory(client: DbClient, row: any, catalog: CatalogRepositoryFactory): Promise<void> {
  const inventoryState = row.inventoryState ?? row.inventory_state;
  if (!['reserved', 'consumed'].includes(inventoryState)) return;
  const ids = [...new Set((row.items as OrderItem[]).map(item => item.watchId))].sort();
  if (ids.length) {
    await client.$queryRaw`SELECT id FROM watches WHERE id=ANY(${ids}::uuid[]) ORDER BY id FOR UPDATE`;
    await client.$queryRaw`SELECT id FROM watch_variants WHERE watch_id=ANY(${ids}::uuid[]) ORDER BY id FOR UPDATE`;
  }
  const repository = catalog(client);
  const before = new Map();
  for (const id of ids) before.set(id, await repository.findById(id));
  for (const item of row.items as OrderItem[]) {
    if (item.variantId) {
      await client.watchVariant.updateMany({
        where: { id: item.variantId, watchId: item.watchId },
        data: { stockQuantity: { increment: item.quantity } },
      });
    } else {
      await client.watch.updateMany({
        where: { id: item.watchId },
        data: { stockQuantity: { increment: item.quantity } },
      });
    }
  }
  await client.order.update({ where: { id: row.id }, data: { inventoryState: 'released' } });
  for (const id of ids) {
    const after = await repository.findById(id);
    if (before.get(id) && after) await enqueueRestockAlerts(client, before.get(id), after);
  }
}

export async function releaseCoupon(client: DbClient, row: any): Promise<void> {
  const couponState = row.couponState ?? row.coupon_state;
  const couponCode = row.couponCode ?? row.coupon_code;
  if (couponState !== 'reserved' || !couponCode) return;
  await client.$executeRaw`UPDATE discount_codes SET used_count=GREATEST(0,used_count-1) WHERE code=${couponCode}`;
  await client.order.update({ where: { id: row.id }, data: { couponState: 'released' } });
}
