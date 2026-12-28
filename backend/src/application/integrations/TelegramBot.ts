import { withTransaction, type DbClient } from '../../domain/ports/Database';
import { WatchRepository } from '../../domain/repositories/WatchRepository';
import { OrderService } from '../services/OrderService';
import { HttpError } from '../errors';
import { object, uuid } from '../validation';
import { enqueueNotification } from '../notifications/outbox';
import { AnalyticsService } from '../analytics/AnalyticsService';
import { MarketingService } from '../marketing/MarketingService';

export class TelegramBot {
  private processing = new Map<number, Promise<void>>();
  constructor(private db: DbClient, private orders: OrderService, private catalog: WatchRepository, private env: NodeJS.ProcessEnv = process.env) {}

  async handle(raw: unknown): Promise<void> {
    const update = object(raw);
    if (!Number.isSafeInteger(update.update_id) || Number(update.update_id) < 0) throw new HttpError(400, 'Invalid Telegram update');
    const id = Number(update.update_id), current = this.processing.get(id);
    if (current) return current;
    const work = this.process(id, update);
    this.processing.set(id, work);
    try { await work; } finally { this.processing.delete(id); }
  }

  private async process(id: number, update: Record<string, unknown>) {
    const message = update.message as any;
    const chat = String(message?.chat?.id || '');
    const allowed = (this.env.TELEGRAM_ADMIN_CHAT_IDS || '').split(',').map(s => s.trim());
    if (!message || message.chat?.type !== 'private' || !allowed.includes(chat) || String(message.from?.id) !== chat) throw new HttpError(403, 'Telegram administrator chat is not authorized');
    const updateId = BigInt(id);
    await this.db.telegramUpdate.createMany({ data: [{ updateId }], skipDuplicates: true });
    const row = await this.db.telegramUpdate.findUnique({ where: { updateId }, select: { processed: true } });
    if (row?.processed) return;
    let reply: string;
    try { reply = await this.command(String(message.text || '')); }
    catch (error) { if (!(error instanceof HttpError) || error.status >= 500) throw error; reply = error.message; }
    await withTransaction(this.db, async tx => {
      await enqueueNotification(tx, { kind: 'telegram_reply', recipient: chat, payload: { text: reply }, dedupeKey: `telegram-reply:${id}` });
      await tx.telegramUpdate.update({ where: { updateId }, data: { processed: true } });
    });
  }

  private async command(value: string): Promise<string> {
    const [command, ...args] = value.trim().split(/\s+/);
    if (command === '/stats') {
      const summary = await new AnalyticsService(this.db).getSummary({ days: 1 });
      const topSource = summary.sources[0]?.source || 'direct';
      return [
        'ARIWATCH stats (last 24h)',
        `Online (5m): ${summary.realtime.activeVisitors} visitors / ${summary.realtime.activeSessions} sessions`,
        `Page views: ${summary.totals.pageViews}`,
        `Unique visitors: ${summary.totals.uniqueVisitors}`,
        `Watch views: ${summary.totals.watchViews}`,
        `Add to cart: ${summary.totals.addToCart}`,
        `Orders paid: ${summary.totals.orders}`,
        `Top source: ${topSource}`,
      ].join('\n');
    }
    if (command === '/marketing') {
      const m = await new MarketingService(this.db, this.catalog).getIntelligenceReport(30);
      const topGap = m.competitors.assortmentGaps[0];
      const topDemand = m.demandHighlights.missingWatches[0];
      const topAction = m.actionPlan[0];
      return [
        'ARIWATCH marketing brief (30d)',
        `Overpriced vs competitors: ${m.summary.overpricedCount}`,
        `Competitor assortment gaps: ${m.summary.assortmentGapCount}`,
        `Top gap: ${topGap ? `${topGap.brand} ${topGap.modelName}` : 'none'}`,
        `Top customer demand: ${topDemand ? `${topDemand.brand} ${topDemand.modelLabel}` : 'none'}`,
        `Top channel: ${m.channels[0]?.channel || 'direct'}`,
        `Top action: ${topAction ? topAction.titleEn : 'none'}`,
      ].join('\n');
    }
    if (command === '/orders') {
      const orders = await this.orders.list();
      return orders.slice(0, 10).map(order => `${order.id}\n${order.status} · ${order.total} toman`).join('\n\n') || 'No orders yet.';
    }
    if (command === '/status' && args.length === 2) {
      const order = await this.orders.setStatus(uuid(args[0]), args[1]);
      return `${order.id}: ${order.status}${(order as any).refundDue ? '\nManual refund required.' : ''}`;
    }
    if (['/stock', '/price'].includes(command) && [2, 3].includes(args.length)) {
      const id = uuid(args[0]), variantId = args.length === 3 ? uuid(args[1]) : null;
      const amount = Number(args[args.length - 1]);
      if (!Number.isSafeInteger(amount) || amount < (command === '/price' ? 1 : 0) || amount > (command === '/price' ? 100_000_000 : 1_000_000)) throw new HttpError(400, 'Invalid whole amount');
      const watch = await this.catalog.findById(id, { includeDrafts: true });
      if (!watch) throw new HttpError(404, 'Watch not found');
      const field = command === '/stock' ? 'stockQuantity' : 'price';
      if (variantId) {
        if (!watch.variants?.some(variant => variant.id === variantId)) throw new HttpError(404, 'Variant not found');
        await this.catalog.update(id, { variants: watch.variants.map(variant => variant.id === variantId ? { ...variant, [field]: amount } : variant) });
      } else {
        if (watch.variants?.length) throw new HttpError(400, 'Include the variant ID');
        await this.catalog.update(id, { [field]: amount });
      }
      return `${watch.name}: ${field} = ${amount}`;
    }
    return 'ARIWATCH commands:\n/stats\n/marketing\n/orders\n/status ORDER_ID confirmed|shipped|cancelled\n/stock WATCH_ID [VARIANT_ID] QUANTITY\n/price WATCH_ID [VARIANT_ID] TOMAN\n/help';
  }
}
