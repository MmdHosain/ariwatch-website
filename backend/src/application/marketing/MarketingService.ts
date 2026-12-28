import { withTransaction, type DbClient } from '../../domain/ports/Database';
import type { WatchRepository } from '../../domain/repositories/WatchRepository';
import { HttpError } from '../errors';
import { uuid } from '../validation';
import { DemandService } from '../demand/DemandService';
import { parseBulkSignalsInput, parseCompetitorSignalInput, type ParsedCompetitorSignal } from './marketingInput';
import { analyzeCompetitors } from './competitorAnalyzer';
import { analyzeChannels, analyzeContentAndSeoGaps, analyzeConversionAndPromotion, buildActionPlan } from './marketingAnalyzer';

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_EVENTS = 50_000;

function serializeSignal(row: any) {
  return {
    id: row.id, sourceName: row.sourceName, sourceType: row.sourceType, signalKind: row.signalKind,
    brand: row.brand, modelName: row.modelName, referenceCode: row.referenceCode, normalizedKey: row.normalizedKey,
    priceToman: row.priceToman !== null && row.priceToman !== undefined ? Number(row.priceToman) : null,
    priceUsd: row.priceUsd !== null && row.priceUsd !== undefined ? Number(row.priceUsd) : null,
    inStock: Boolean(row.inStock), popularityScore: Number(row.popularityScore), url: row.url, notes: row.notes,
    observedAt: new Date(row.observedAt).toISOString(),
    createdAt: new Date(row.createdAt).toISOString(),
    updatedAt: new Date(row.updatedAt).toISOString(),
  };
}

function upsertData(s: ParsedCompetitorSignal) {
  return {
    sourceName: s.sourceName, sourceType: s.sourceType, signalKind: s.signalKind,
    brand: s.brand, modelName: s.modelName, referenceCode: s.referenceCode, normalizedKey: s.normalizedKey,
    priceToman: s.priceToman, priceUsd: s.priceUsd, inStock: s.inStock,
    popularityScore: s.popularityScore, url: s.url, notes: s.notes, observedAt: s.observedAt,
  };
}

export class MarketingService {
  constructor(private db: DbClient, private catalog?: WatchRepository) {}

  async upsertSignal(raw: unknown) {
    const parsed = parseCompetitorSignalInput(raw);
    const data = upsertData(parsed);
    const row = await this.db.competitorSignal.upsert({
      where: {
        sourceName_normalizedKey_signalKind: {
          sourceName: parsed.sourceName,
          normalizedKey: parsed.normalizedKey,
          signalKind: parsed.signalKind,
        },
      },
      create: data,
      update: data,
    });
    return serializeSignal(row);
  }

  async upsertSignalsBulk(raw: unknown) {
    const items = parseBulkSignalsInput(raw);
    await withTransaction(this.db, async tx => {
      for (const item of items) {
        const data = upsertData(item);
        await tx.competitorSignal.upsert({
          where: {
            sourceName_normalizedKey_signalKind: {
              sourceName: item.sourceName,
              normalizedKey: item.normalizedKey,
              signalKind: item.signalKind,
            },
          },
          create: data,
          update: data,
        });
      }
    });
    return { upsertedCount: items.length };
  }

  async deleteSignal(idRaw: unknown) {
    const id = uuid(idRaw, 'Signal ID');
    const deleted = await this.db.competitorSignal.deleteMany({ where: { id } });
    if (deleted.count === 0) throw new HttpError(404, 'Signal not found');
  }

  async listSignals() {
    const rows = await this.db.competitorSignal.findMany({
      orderBy: { observedAt: 'desc' },
      take: 500,
    });
    return rows.map(serializeSignal);
  }

  async getIntelligenceReport(daysInput = 30) {
    const now = new Date();
    const days = Math.max(1, Math.min(365, Math.round(daysInput || 30)));
    const start = new Date(now.getTime() - days * DAY_MS);

    const [
      demandReport,
      watchRows,
      competitivePrices,
      signals,
      analyticsEvents,
      blogArticles,
      paidOrders,
      newsletterCount,
      activeCouponCount,
    ] = await Promise.all([
      new DemandService(this.db, this.catalog).getReport(days),
      this.db.watch.findMany({
        where: { category: 'original' },
        select: {
          id: true, name: true, sku: true, status: true, price: true,
          salePrice: true, saleStartsAt: true, saleEndsAt: true,
          description: true, imageUrl: true, metaTitle: true, metaDescription: true,
          stockQuantity: true,
          variants: { select: { stockQuantity: true, price: true } },
          _count: { select: { wishlistItems: true } },
        },
      }),
      this.db.competitivePrice.findMany({ orderBy: { observedAt: 'desc' }, take: 1000 }),
      this.db.competitorSignal.findMany({ orderBy: { observedAt: 'desc' }, take: 1000 }),
      this.db.analyticsEvent.findMany({
        where: { createdAt: { gte: start, lte: now } },
        select: { eventType: true, visitorHash: true, watchId: true, referrerHost: true, utmSource: true, utmMedium: true, utmCampaign: true },
        take: MAX_EVENTS,
      }),
      this.db.blogArticle.findMany({ where: { status: 'published' }, select: { title: true, excerpt: true }, take: 500 }),
      this.db.order.findMany({ where: { paidAt: { gte: start, lte: now } }, select: { items: true }, take: 2000 }),
      this.db.newsletterSubscription.count(),
      this.db.discountCode.count({ where: { enabled: true, endsAt: { gt: now } } }),
    ]);

    const originalWatches = watchRows.map(w => ({
      ...w,
      price: w.price !== null ? Number(w.price) : null,
      salePrice: w.salePrice !== null ? Number(w.salePrice) : null,
      variants: w.variants.map(v => ({ stockQuantity: v.stockQuantity, price: Number(v.price) })),
      wishlistCount: w._count.wishlistItems,
    }));
    const originalWatchIds = new Set(originalWatches.map(w => w.id));
    const paidOrdersByWatch = new Map<string, number>();
    for (const order of paidOrders) {
      if (!Array.isArray(order.items)) continue;
      for (const item of order.items as any[]) {
        const wid = typeof item?.watchId === 'string' ? item.watchId : '';
        if (wid && originalWatchIds.has(wid)) {
          paidOrdersByWatch.set(wid, (paidOrdersByWatch.get(wid) || 0) + (Number(item?.quantity) || 1));
        }
      }
    }

    const competitors = analyzeCompetitors(originalWatches, competitivePrices, signals, now);
    const { channels, campaigns } = analyzeChannels(analyticsEvents, originalWatchIds);
    const { conversionLeaks, promoteWinners } = analyzeConversionAndPromotion(originalWatches, analyticsEvents, paidOrdersByWatch, competitors.pricePositioning, now);
    const { contentOpportunities, seoAudit } = analyzeContentAndSeoGaps(originalWatches, blogArticles, demandReport.missingWatches, competitors.assortmentGaps);
    const overpricedCount = competitors.pricePositioning.filter(p => p.position === 'overpriced').length;
    const actionPlan = buildActionPlan({
      overpricedCount,
      assortmentGapCount: competitors.assortmentGaps.length,
      leakCount: conversionLeaks.length,
      seoIssueCount: seoAudit.length,
      contentGapCount: contentOpportunities.length,
      topGapModel: competitors.assortmentGaps[0] ? `${competitors.assortmentGaps[0].brand} ${competitors.assortmentGaps[0].modelName}` : undefined,
      topLeakId: conversionLeaks[0]?.watchId,
      topLeakName: conversionLeaks[0]?.name,
      topChannel: channels[0]?.channel,
    });

    return {
      summary: {
        overpricedCount,
        priceAdvantageCount: competitors.pricePositioning.filter(p => p.position === 'advantage').length,
        assortmentGapCount: competitors.assortmentGaps.length,
        conversionLeakCount: conversionLeaks.length,
        contentGapCount: contentOpportunities.length,
        seoIssueCount: seoAudit.length,
        trackedSignalsCount: signals.length,
        openDemandRequests: demandReport.summary.openRequestCount,
      },
      actionPlan,
      competitors,
      demandHighlights: { missingWatches: demandReport.missingWatches.slice(0, 15), brandGaps: demandReport.brandGaps.slice(0, 15), restockPriorities: demandReport.restockPriorities.slice(0, 15) },
      channels,
      campaigns,
      conversionLeaks,
      promoteWinners,
      contentOpportunities,
      seoAudit,
      audienceReadiness: { newsletterCount, activeCouponCount, openDemandRequests: demandReport.summary.openRequestCount },
      signals: signals.slice(0, 100).map(serializeSignal),
      range: { from: start.toISOString(), to: now.toISOString(), days },
    };
  }
}
