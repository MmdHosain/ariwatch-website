import type { Prisma } from '@prisma/client';
import { withTransaction, type DbClient } from '../../domain/ports/Database';
import { mergeStorefrontConfig, type StoreSettings } from '../../domain/entities/StoreSettings';
import { HttpError } from '../errors';
import { storeSettingsInput } from './input';

function mergeStorefrontPatch(current: unknown, patch: Record<string, Record<string, unknown>>) {
  const base = (current && typeof current === 'object' && !Array.isArray(current) ? current : {}) as Record<string, any>;
  const keys = new Set([...Object.keys(base), ...Object.keys(patch)]);
  const merged: Record<string, unknown> = {};
  for (const key of keys) {
    const left = base[key] && typeof base[key] === 'object' ? base[key] : {};
    const right = patch[key] && typeof patch[key] === 'object' ? patch[key] : {};
    merged[key] = { ...left, ...right };
  }
  return merged as Prisma.InputJsonValue;
}

export class StoreSettingsService {
  constructor(private db: DbClient) {}

  private map(row: { shippingCost: any; heroStyle: string; storefrontConfig: unknown } | null): StoreSettings {
    if (!row) throw new HttpError(503, 'Store settings are unavailable');
    return {
      shippingCost: Number(row.shippingCost),
      heroStyle: row.heroStyle as StoreSettings['heroStyle'],
      storefront: mergeStorefrontConfig(row.storefrontConfig),
    };
  }

  async get(): Promise<StoreSettings> {
    const row = await this.db.storeSettings.findUnique({ where: { id: true } });
    return this.map(row);
  }

  async update(body: unknown): Promise<StoreSettings> {
    const input = storeSettingsInput(body);
    return withTransaction(this.db, async tx => {
      const current = await tx.storeSettings.findUnique({ where: { id: true } });
      if (!current) throw new HttpError(503, 'Store settings are unavailable');
      const updated = await tx.storeSettings.update({
        where: { id: true },
        data: {
          ...(input.shippingCost !== undefined ? { shippingCost: input.shippingCost } : {}),
          ...(input.heroStyle !== undefined ? { heroStyle: input.heroStyle } : {}),
          ...(input.storefront ? { storefrontConfig: mergeStorefrontPatch(current.storefrontConfig, input.storefront) } : {}),
        },
      });
      return this.map(updated);
    });
  }
}
