import { withTransaction, type PrismaDb } from '../../domain/ports/Database';
import { IntegrationProviders } from '../../domain/integrations/IntegrationPorts';
import { HttpError } from '../errors';
import { MarketplaceMappings } from './MarketplaceMappings';
import { PriceReports } from './PriceReports';

export class IntegrationService {
  readonly prices: PriceReports;
  readonly mappings: MarketplaceMappings;
  private running = new Set<string>();
  constructor(private db: PrismaDb, readonly providers: IntegrationProviders) {
    this.prices = new PriceReports(db); this.mappings = new MarketplaceMappings(db);
  }

  async status() {
    const [runs, groups] = await Promise.all([
      this.db.integrationRun.findMany({ orderBy: { provider: 'asc' } }),
      this.db.notificationOutbox.groupBy({ by: ['status'], _count: { _all: true } }),
    ]);
    return {
      providers: ['instagram', 'prices', 'basalam'].map(provider => {
        const run = runs.find(row => row.provider === provider);
        return {
          provider,
          configured: this.providers[provider as 'instagram' | 'prices' | 'basalam'].configured(),
          ...(run ? {
            status: run.status,
            last_success_at: run.lastSuccessAt,
            last_attempt_at: run.lastAttemptAt,
            last_error: run.lastError,
          } : { status: 'not_connected' }),
        };
      }),
      notifications: groups.map(g => ({ status: g.status, count: g._count._all })),
      smsConfigured: this.providers.notifications.configured('order_status_sms'),
      telegramConfigured: this.providers.notifications.configured('telegram_reply'),
      torobConfigured: process.env.TOROB_ENABLED === 'true' && Boolean(process.env.API_PUBLIC_URL),
    };
  }

  async posts() {
    const rows = await this.db.socialPost.findMany({ orderBy: { publishedAt: 'desc' }, take: 12 });
    return rows.map(row => ({
      id: row.id, caption: row.caption, permalink: row.permalink,
      imageUrl: row.imageUrl, publishedAt: new Date(row.publishedAt).toISOString(),
    }));
  }

  async refresh(provider: string): Promise<void> {
    if (!['instagram', 'prices', 'basalam'].includes(provider)) throw new HttpError(400, 'Unknown integration');
    if (!this.providers[provider as 'instagram' | 'prices' | 'basalam'].configured()) throw new HttpError(503, 'Integration is not configured');
    if (this.running.has(provider)) throw new HttpError(409, 'This integration is already syncing');
    this.running.add(provider);
    try {
      const now = new Date();
      await this.db.integrationRun.upsert({
        where: { provider },
        create: { provider, status: 'syncing', lastAttemptAt: now },
        update: { status: 'syncing', lastAttemptAt: now, lastError: null },
      });
      if (provider === 'instagram') {
        const posts = await this.providers.instagram.readPosts();
        await withTransaction(this.db, async tx => {
          await tx.socialPost.deleteMany();
          if (posts.length) {
            await tx.socialPost.createMany({
              data: posts.map(post => ({
                id: post.id, caption: post.caption, permalink: post.permalink,
                imageUrl: post.imageUrl, publishedAt: new Date(post.publishedAt),
              })),
            });
          }
        });
      } else if (provider === 'prices') {
        const watches = await this.db.watch.findMany({ where: { status: 'published' }, orderBy: { name: 'asc' }, take: 2000, select: { id: true, name: true } });
        await this.prices.save(await this.providers.prices.readPrices(watches));
      } else {
        await this.providers.basalam.publish(await this.mappings.publications());
      }
      await this.db.integrationRun.update({
        where: { provider },
        data: { status: 'ready', lastSuccessAt: new Date(), lastError: null },
      });
    } catch (error) {
      await this.db.integrationRun.update({
        where: { provider },
        data: { status: 'failed', lastError: 'Sync failed; check credentials and provider access' },
      });
      throw error;
    } finally { this.running.delete(provider); }
  }

  async refreshConfigured(): Promise<void> {
    for (const provider of ['instagram', 'prices', 'basalam']) {
      if (this.providers[provider as 'instagram' | 'prices' | 'basalam'].configured()) await this.refresh(provider).catch(() => undefined);
    }
  }
}
