import { withTransaction, type DbClient } from '../../domain/ports/Database';
import { PriceObservation } from '../../domain/integrations/IntegrationPorts';
import { object, text, uuid } from '../validation';
import { HttpError } from '../errors';

export class PriceReports {
  constructor(private db: DbClient) {}

  async list() {
    const rows = await this.db.competitivePrice.findMany({
      orderBy: { observedAt: 'desc' },
      take: 1000,
      include: { watch: { select: { name: true, price: true } } },
    });
    return rows.map(row => {
      const storePrice = row.watch.price === null ? 0 : Number(row.watch.price);
      return {
        id: row.id,
        watchId: row.watchId,
        name: row.watch.name,
        storePrice,
        priceToman: Number(row.priceToman),
        difference: storePrice - Number(row.priceToman),
        source: row.source,
        url: row.url,
        observedAt: new Date(row.observedAt).toISOString(),
      };
    });
  }

  async save(observations: PriceObservation[]): Promise<void> {
    await withTransaction(this.db, async tx => {
      for (const row of observations) {
        const observedAt = new Date(row.observedAt);
        await tx.$executeRaw`
          INSERT INTO competitive_prices(watch_id,source,url,price_toman,observed_at)
          VALUES(${row.watchId}::uuid,${row.source},${row.url},${row.priceToman},${observedAt})
          ON CONFLICT(watch_id,source,url) DO UPDATE SET price_toman=EXCLUDED.price_toman,observed_at=EXCLUDED.observed_at
          WHERE competitive_prices.observed_at<=EXCLUDED.observed_at`;
      }
    });
  }

  async addManual(raw: unknown) {
    const body = object(raw);
    const watchId = uuid(body.watchId);
    const source = text(body.source, 'Source', 120);
    const url = text(body.url, 'Product URL', 2000);
    try { const parsed = new URL(url); if (parsed.protocol !== 'https:' || parsed.username || parsed.password) throw new Error(); }
    catch { throw new HttpError(400, 'Product URL must use HTTPS'); }
    if (!Number.isSafeInteger(body.priceToman) || Number(body.priceToman) <= 0 || Number(body.priceToman) > 10_000_000_000) throw new HttpError(400, 'Enter a whole positive toman amount');
    const watch = await this.db.watch.findUnique({ where: { id: watchId }, select: { id: true } });
    if (!watch) throw new HttpError(404, 'Watch not found');
    await this.save([{ watchId, source, url, priceToman: Number(body.priceToman), observedAt: new Date().toISOString() }]);
  }
}
