import type { DbClient } from '../../domain/ports/Database';
import { parseCollectEvent, type CollectMeta } from './analyticsInput';

const MAX_EVENT_ROWS = 50_000;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface AnalyticsRangeQuery {
  days?: number;
  from?: Date;
  to?: Date;
}

function buildDailyBuckets(start: Date, end: Date): Map<string, { views: number; visitors: Set<string> }> {
  const buckets = new Map<string, { views: number; visitors: Set<string> }>();
  const cursor = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate()));
  const endDay = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate()));
  while (cursor <= endDay) {
    buckets.set(cursor.toISOString().slice(0, 10), { views: 0, visitors: new Set() });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return buckets;
}

export class AnalyticsService {
  constructor(private db: DbClient) {}

  async collect(raw: unknown, meta: CollectMeta): Promise<{ recorded: boolean }> {
    const parsed = parseCollectEvent(raw, meta);
    if (!parsed) return { recorded: false };
    await this.db.analyticsEvent.create({ data: parsed });
    return { recorded: true };
  }

  async getSummary(query: AnalyticsRangeQuery = {}) {
    const now = new Date();
    const end = query.to && !Number.isNaN(query.to.getTime()) ? query.to : now;
    const requestedDays = Math.max(1, Math.min(90, Math.round(query.days || 7)));
    let start = query.from && !Number.isNaN(query.from.getTime())
      ? query.from
      : new Date(end.getTime() - requestedDays * DAY_MS);
    if (start > end) start = new Date(end.getTime() - 7 * DAY_MS);
    if (end.getTime() - start.getTime() > 90 * DAY_MS) start = new Date(end.getTime() - 90 * DAY_MS);
    const days = query.from ? Math.max(1, Math.ceil((end.getTime() - start.getTime()) / DAY_MS)) : requestedDays;
    const fiveMinAgo = new Date(now.getTime() - 5 * 60 * 1000);

    const [realtimeRows, rows, ordersCount] = await Promise.all([
      this.db.analyticsEvent.findMany({
        where: { createdAt: { gte: fiveMinAgo } },
        select: { visitorHash: true, sessionId: true },
      }),
      this.db.analyticsEvent.findMany({
        where: { createdAt: { gte: start, lte: end } },
        orderBy: { createdAt: 'desc' },
        take: MAX_EVENT_ROWS,
      }),
      this.db.order.count({ where: { paidAt: { gte: start, lte: end } } }),
    ]);

    const activeVisitors = new Set(realtimeRows.map(r => r.visitorHash)).size;
    const activeSessions = new Set(realtimeRows.map(r => r.sessionId)).size;
    const allVisitors = new Set<string>();
    const allSessions = new Set<string>();
    const dailyMap = buildDailyBuckets(start, end);
    const pagesMap = new Map<string, { views: number; visitors: Set<string> }>();
    const watchMap = new Map<string, { views: number; addToCart: number; consultations: number }>();
    const sourceMap = new Map<string, { views: number; visitors: Set<string> }>();
    const browserMap = new Map<string, number>();
    const devices = { mobile: 0, desktop: 0, tablet: 0 };

    let pageViews = 0, watchViews = 0, addToCart = 0, beginCheckout = 0, conciergeSubmits = 0, consultationClicks = 0;

    for (const row of rows) {
      allVisitors.add(row.visitorHash);
      allSessions.add(row.sessionId);
      const isNav = row.eventType === 'page_view' || row.eventType === 'watch_view';
      const source = row.utmSource || row.referrerHost || 'direct';

      if (isNav) {
        pageViews++;
        const dayKey = row.createdAt.toISOString().slice(0, 10);
        const day = dailyMap.get(dayKey);
        if (day) { day.views++; day.visitors.add(row.visitorHash); }

        let p = pagesMap.get(row.path);
        if (!p) { p = { views: 0, visitors: new Set() }; pagesMap.set(row.path, p); }
        p.views++; p.visitors.add(row.visitorHash);

        let s = sourceMap.get(source);
        if (!s) { s = { views: 0, visitors: new Set() }; sourceMap.set(source, s); }
        s.views++; s.visitors.add(row.visitorHash);

        if (row.deviceType === 'mobile' || row.deviceType === 'tablet' || row.deviceType === 'desktop') {
          devices[row.deviceType]++;
        }
        browserMap.set(row.browser, (browserMap.get(row.browser) || 0) + 1);
      }

      if (row.eventType === 'watch_view') {
        watchViews++;
        if (row.watchId) {
          const w = watchMap.get(row.watchId) || { views: 0, addToCart: 0, consultations: 0 };
          w.views++; watchMap.set(row.watchId, w);
        }
      } else if (row.eventType === 'add_to_cart') {
        addToCart++;
        if (row.watchId) {
          const w = watchMap.get(row.watchId) || { views: 0, addToCart: 0, consultations: 0 };
          w.addToCart++; watchMap.set(row.watchId, w);
        }
      } else if (row.eventType === 'whatsapp_click' || row.eventType === 'telegram_click') {
        consultationClicks++;
        if (row.watchId) {
          const w = watchMap.get(row.watchId) || { views: 0, addToCart: 0, consultations: 0 };
          w.consultations++; watchMap.set(row.watchId, w);
        }
      } else if (row.eventType === 'begin_checkout') {
        beginCheckout++;
      } else if (row.eventType === 'concierge_submit') {
        conciergeSubmits++;
      }
    }

    const topWatchIds = Array.from(watchMap.entries())
      .sort((a, b) => b[1].views - a[1].views || b[1].consultations - a[1].consultations || b[1].addToCart - a[1].addToCart)
      .slice(0, 10)
      .map(([id]) => id);
    const watches = topWatchIds.length
      ? await this.db.watch.findMany({
          where: { id: { in: topWatchIds } },
          select: { id: true, name: true, category: true },
        })
      : [];
    const watchInfo = new Map(watches.map(w => [w.id, w]));

    return {
      realtime: { activeVisitors, activeSessions },
      totals: {
        pageViews,
        uniqueVisitors: allVisitors.size,
        sessions: allSessions.size,
        watchViews,
        addToCart,
        beginCheckout,
        conciergeSubmits,
        consultationClicks,
        orders: ordersCount,
      },
      daily: Array.from(dailyMap.entries()).map(([date, v]) => ({
        date,
        pageViews: v.views,
        uniqueVisitors: v.visitors.size,
      })),
      topPages: Array.from(pagesMap.entries())
        .map(([path, v]) => ({ path, views: v.views, visitors: v.visitors.size }))
        .sort((a, b) => b.views - a.views)
        .slice(0, 10),
      topWatches: topWatchIds.map(watchId => {
        const stats = watchMap.get(watchId)!;
        const info = watchInfo.get(watchId);
        return {
          watchId,
          name: info?.name || watchId.slice(0, 8),
          category: info?.category || 'original',
          views: stats.views,
          addToCart: stats.addToCart,
          consultations: stats.consultations,
        };
      }),
      sources: Array.from(sourceMap.entries())
        .map(([source, v]) => ({ source, views: v.views, visitors: v.visitors.size }))
        .sort((a, b) => b.views - a.views)
        .slice(0, 10),
      devices,
      browsers: Array.from(browserMap.entries())
        .map(([browser, count]) => ({ browser, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 6),
      recentVisits: rows.slice(0, 25).map(row => ({
        id: row.id,
        eventType: row.eventType,
        visitorShortId: row.visitorHash.slice(0, 8),
        authenticated: Boolean(row.userId),
        path: row.path,
        lang: row.lang,
        source: row.utmSource || row.referrerHost || 'direct',
        deviceType: row.deviceType,
        browser: row.browser,
        country: row.country,
        createdAt: row.createdAt.toISOString(),
      })),
      range: { from: start.toISOString(), to: end.toISOString(), days },
      truncated: rows.length >= MAX_EVENT_ROWS,
    };
  }
}
