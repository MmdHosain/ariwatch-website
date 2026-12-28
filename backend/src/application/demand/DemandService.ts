import type { DbClient } from '../../domain/ports/Database';
import type { WatchRepository } from '../../domain/repositories/WatchRepository';
import { HttpError } from '../errors';
import { uuid } from '../validation';
import {
  parseCreateDraftInput,
  parseDemandRequestInput,
  parseDemandUpdateInput,
  parseSearchLogInput,
  type DemandMeta,
} from './demandInput';
import { buildDemandReport } from './demandReportBuilder';

const DAY_MS = 24 * 60 * 60 * 1000;
const DEDUPE_MS = 10 * 60 * 1000;
const MAX_ROWS = 50_000;

function makeDraftSku(brand: string, ref: string): string | null {
  if (!ref) return null;
  const brandSlug = brand.toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 20) || 'ORIG';
  const refSlug = ref.toUpperCase().replace(/[^A-Z0-9.\-]+/g, '').replace(/^-|-$/g, '').slice(0, 60);
  return refSlug ? `${brandSlug}-${refSlug}` : null;
}

export class DemandService {
  constructor(private db: DbClient, private catalog?: WatchRepository) {}

  async recordSearch(raw: unknown, meta: DemandMeta): Promise<{ recorded: boolean }> {
    const parsed = parseSearchLogInput(raw, meta);
    if (!parsed) return { recorded: false };
    const tenMinAgo = new Date(Date.now() - DEDUPE_MS);
    const existing = await this.db.watchSearchEvent.findFirst({
      where: {
        visitorHash: parsed.visitorHash,
        normalizedQuery: parsed.normalizedQuery,
        createdAt: { gte: tenMinAgo },
      },
      select: { id: true },
    });
    if (existing) return { recorded: false };
    await this.db.watchSearchEvent.create({ data: parsed });
    return { recorded: true };
  }

  async createRequest(raw: unknown, meta: DemandMeta) {
    const parsed = parseDemandRequestInput(raw, meta);
    const created = await this.db.watchDemandRequest.create({
      data: parsed,
      select: { id: true, brand: true, modelQuery: true, referenceCode: true },
    });
    return created;
  }

  async updateRequest(idRaw: unknown, raw: unknown) {
    const id = uuid(idRaw, 'Request ID');
    const patch = parseDemandUpdateInput(raw);
    if (patch.linkedWatchId) {
      const watch = await this.db.watch.findUnique({ where: { id: patch.linkedWatchId }, select: { id: true } });
      if (!watch) throw new HttpError(404, 'Linked watch not found');
    }
    const existing = await this.db.watchDemandRequest.findUnique({ where: { id }, select: { id: true } });
    if (!existing) throw new HttpError(404, 'Demand request not found');
    const updated = await this.db.watchDemandRequest.update({ where: { id }, data: patch });
    return {
      ...updated,
      budgetToman: updated.budgetToman !== null ? Number(updated.budgetToman) : null,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    };
  }

  async createOriginalDraft(raw: unknown) {
    if (!this.catalog) throw new HttpError(500, 'Catalog repository is unavailable');
    const input = parseCreateDraftInput(raw);
    const name = input.referenceCode && !input.modelQuery.toLowerCase().includes(input.referenceCode.toLowerCase())
      ? `${input.brand} ${input.modelQuery} (${input.referenceCode})`
      : input.modelQuery.toLowerCase().includes(input.brand.toLowerCase())
        ? input.modelQuery
        : `${input.brand} ${input.modelQuery}`;
    const trimmedName = name.slice(0, 255);
    const description = input.description || [
      `پیش‌نویس ساعت اورجینال ${trimmedName}.`,
      input.referenceCode ? `رفرنس: ${input.referenceCode}` : '',
      'ایجادشده از گزارش تقاضای مشتریان — پیش از انتشار، مشخصات فنی، تصویر استودیویی و قیمت نهایی را تکمیل کنید.',
    ].filter(Boolean).join('\n');
    const features = input.features || [
      `برند: ${input.brand}`,
      input.referenceCode ? `رفرنس: ${input.referenceCode}` : '',
      'دسته: اورجینال (Original)',
      input.approxUsdMsrp ? `قیمت رسمی تقریبی (MSRP): $${input.approxUsdMsrp.toLocaleString('en-US')}` : '',
    ].filter(Boolean).join('\n');

    let sku = makeDraftSku(input.brand, input.referenceCode);
    if (sku) {
      const taken = await this.db.watch.findFirst({ where: { sku }, select: { id: true } });
      if (taken) sku = null;
    }

    const watch = await this.catalog.create({
      name: trimmedName, description, price: null, imageUrl: '', category: 'original', status: 'draft',
      stockQuantity: 0, sku, features, metaTitle: trimmedName.slice(0, 160),
      metaDescription: `ساعت اورجینال ${trimmedName} با ضمانت اصالت در AriWatch.`.slice(0, 320),
      salePrice: null, saleStartsAt: null, saleEndsAt: null, variants: [],
    });

    const matchConditions = [
      ...(input.requestIds.length ? [{ id: { in: input.requestIds } }] : []),
      ...(input.normalizedKey ? [{ normalizedKey: input.normalizedKey, status: { in: ['new', 'reviewing'] } }] : []),
    ];
    let linkedRequestCount = 0;
    if (matchConditions.length) {
      const updated = await this.db.watchDemandRequest.updateMany({
        where: { OR: matchConditions },
        data: { linkedWatchId: watch.id, status: 'sourcing' },
      });
      linkedRequestCount = updated.count;
    }
    return { watch, linkedRequestCount };
  }

  async getReport(daysInput = 30) {
    const days = Math.max(1, Math.min(365, Math.round(daysInput || 30)));
    const end = new Date();
    const start = new Date(end.getTime() - days * DAY_MS);

    const [watchRows, searchEvents, demandRequests, conciergeRequests] = await Promise.all([
      this.db.watch.findMany({
        where: { category: 'original' },
        select: {
          id: true, name: true, sku: true, status: true, category: true, stockQuantity: true,
          variants: { select: { stockQuantity: true } },
          _count: { select: { wishlistItems: true } },
        },
      }),
      this.db.watchSearchEvent.findMany({
        where: { createdAt: { gte: start, lte: end } },
        orderBy: { createdAt: 'desc' },
        take: MAX_ROWS,
      }),
      this.db.watchDemandRequest.findMany({
        orderBy: { createdAt: 'desc' },
        take: 500,
      }),
      this.db.conciergeRequest.findMany({
        where: { createdAt: { gte: start, lte: end } },
        orderBy: { createdAt: 'desc' },
        take: 500,
        select: { id: true, model: true, createdAt: true },
      }),
    ]);

    const originalIds = watchRows.map(w => w.id);
    const [pendingAlertRows, analyticsRows] = originalIds.length
      ? await Promise.all([
          this.db.stockAlert.findMany({
            where: { watchId: { in: originalIds }, notificationEnqueuedAt: null },
            select: { watchId: true },
          }),
          this.db.analyticsEvent.findMany({
            where: {
              watchId: { in: originalIds },
              eventType: { in: ['watch_view', 'add_to_cart'] },
              createdAt: { gte: start, lte: end },
            },
            select: { watchId: true, eventType: true },
            take: MAX_ROWS,
          }),
        ])
      : [[], []];

    const alertCount = new Map<string, number>();
    for (const row of pendingAlertRows) alertCount.set(row.watchId, (alertCount.get(row.watchId) || 0) + 1);
    const viewsCount = new Map<string, number>();
    const cartCount = new Map<string, number>();
    for (const row of analyticsRows) {
      if (!row.watchId) continue;
      if (row.eventType === 'watch_view') viewsCount.set(row.watchId, (viewsCount.get(row.watchId) || 0) + 1);
      else if (row.eventType === 'add_to_cart') cartCount.set(row.watchId, (cartCount.get(row.watchId) || 0) + 1);
    }

    const report = buildDemandReport({
      originalWatches: watchRows.map(w => ({
        id: w.id, name: w.name, sku: w.sku, status: w.status, category: w.category,
        stockQuantity: w.stockQuantity, variants: w.variants,
        pendingAlerts: alertCount.get(w.id) || 0,
        wishlistCount: w._count.wishlistItems,
        views: viewsCount.get(w.id) || 0,
        addToCart: cartCount.get(w.id) || 0,
      })),
      searchEvents,
      demandRequests,
      conciergeRequests,
    });

    return { ...report, range: { from: start.toISOString(), to: end.toISOString(), days } };
  }
}
