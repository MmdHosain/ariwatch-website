import { normalizeDemandText } from '../demand/brands';
import { effectiveWatchPrice, type OriginalWatchForMarketing } from './competitorAnalyzer';

export interface AnalyticsRowForMarketing {
  eventType: string;
  visitorHash: string;
  watchId: string | null;
  referrerHost: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
}

export interface PricePositionRow { watchId: string; position: string; diffPercent: number }
export interface AssortmentGapRow { normalizedKey: string; brand: string; modelName: string; referenceCode: string; opportunityScore: number }
export interface MissingWatchRef { normalizedKey: string; brand: string; modelLabel: string; referenceCode: string; demandScore: number }
export interface BlogRef { title: string; excerpt: string }

const stockOf = (w: OriginalWatchForMarketing) => w.variants.length ? w.variants.reduce((s, v) => s + v.stockQuantity, 0) : w.stockQuantity;

export function analyzeChannels(events: AnalyticsRowForMarketing[], originalWatchIds: Set<string>) {
  const chMap = new Map<string, { channel: string; visitors: Set<string>; pageViews: number; originalWatchViews: number; addToCart: number; beginCheckout: number; conciergeSubmits: number }>();
  const campMap = new Map<string, { campaign: string; source: string; medium: string; visitors: Set<string>; originalWatchViews: number; addToCart: number }>();

  for (const e of events) {
    const channel = e.utmSource || e.referrerHost || 'direct';
    let ch = chMap.get(channel);
    if (!ch) { ch = { channel, visitors: new Set(), pageViews: 0, originalWatchViews: 0, addToCart: 0, beginCheckout: 0, conciergeSubmits: 0 }; chMap.set(channel, ch); }
    ch.visitors.add(e.visitorHash);
    if (e.eventType === 'page_view' || e.eventType === 'watch_view') ch.pageViews++;
    if (e.eventType === 'watch_view' && e.watchId && originalWatchIds.has(e.watchId)) ch.originalWatchViews++;
    if (e.eventType === 'add_to_cart' && (!e.watchId || originalWatchIds.has(e.watchId))) ch.addToCart++;
    if (e.eventType === 'begin_checkout') ch.beginCheckout++;
    if (e.eventType === 'concierge_submit') ch.conciergeSubmits++;

    if (e.utmCampaign) {
      const key = `${e.utmCampaign}|${channel}|${e.utmMedium}`;
      let c = campMap.get(key);
      if (!c) { c = { campaign: e.utmCampaign, source: channel, medium: e.utmMedium, visitors: new Set(), originalWatchViews: 0, addToCart: 0 }; campMap.set(key, c); }
      c.visitors.add(e.visitorHash);
      if (e.eventType === 'watch_view' && e.watchId && originalWatchIds.has(e.watchId)) c.originalWatchViews++;
      if (e.eventType === 'add_to_cart' && (!e.watchId || originalWatchIds.has(e.watchId))) c.addToCart++;
    }
  }

  const channels = Array.from(chMap.values()).map(c => ({
    channel: c.channel, visitors: c.visitors.size, pageViews: c.pageViews, originalWatchViews: c.originalWatchViews,
    addToCart: c.addToCart, beginCheckout: c.beginCheckout, conciergeSubmits: c.conciergeSubmits,
    cartRate: c.originalWatchViews > 0 ? Math.round((c.addToCart / c.originalWatchViews) * 1000) / 10 : 0,
  })).sort((a, b) => b.visitors - a.visitors || b.originalWatchViews - a.originalWatchViews).slice(0, 20);

  const campaigns = Array.from(campMap.values()).map(c => ({
    campaign: c.campaign, source: c.source, medium: c.medium, visitors: c.visitors.size,
    originalWatchViews: c.originalWatchViews, addToCart: c.addToCart,
    cartRate: c.originalWatchViews > 0 ? Math.round((c.addToCart / c.originalWatchViews) * 1000) / 10 : 0,
  })).sort((a, b) => b.visitors - a.visitors).slice(0, 20);

  return { channels, campaigns };
}

export function analyzeConversionAndPromotion(
  originalWatches: OriginalWatchForMarketing[],
  events: AnalyticsRowForMarketing[],
  paidOrdersByWatch: Map<string, number>,
  pricePositioning: PricePositionRow[],
  now: Date = new Date()
) {
  const viewsByWatch = new Map<string, number>(), cartByWatch = new Map<string, number>();
  for (const e of events) {
    if (!e.watchId) continue;
    if (e.eventType === 'watch_view') viewsByWatch.set(e.watchId, (viewsByWatch.get(e.watchId) || 0) + 1);
    else if (e.eventType === 'add_to_cart') cartByWatch.set(e.watchId, (cartByWatch.get(e.watchId) || 0) + 1);
  }
  const posByWatch = new Map(pricePositioning.map(p => [p.watchId, p]));
  const published = originalWatches.filter(w => w.status === 'published');

  const conversionLeaks = published.map(w => {
    const views = viewsByWatch.get(w.id) || 0, addToCart = cartByWatch.get(w.id) || 0, orders = paidOrdersByWatch.get(w.id) || 0;
    if (views < 3 || (addToCart > 0 && !(views >= 5 && orders === 0))) return null;
    const issues: string[] = [];
    const pos = posByWatch.get(w.id);
    if (pos?.position === 'overpriced') issues.push('overpriced');
    if (stockOf(w) <= 0) issues.push('out_of_stock');
    if (!w.metaTitle?.trim() || !w.metaDescription?.trim()) issues.push('missing_seo');
    if (w.description.trim().length < 80) issues.push('short_description');
    if (!w.imageUrl?.trim()) issues.push('no_image');
    return { watchId: w.id, name: w.name, views, addToCart, orders, stock: stockOf(w), diffPercent: pos?.diffPercent ?? null, issues };
  }).filter((x): x is NonNullable<typeof x> => x !== null).sort((a, b) => b.views - a.views).slice(0, 30);

  const promoteWinners = published.map(w => {
    const stock = stockOf(w), price = effectiveWatchPrice(w, now);
    if (stock <= 0 || price <= 0) return null;
    const views = viewsByWatch.get(w.id) || 0, addToCart = cartByWatch.get(w.id) || 0;
    const pos = posByWatch.get(w.id);
    const reasons: string[] = [];
    if (pos?.position === 'advantage') reasons.push('price_advantage');
    if (addToCart > 0) reasons.push('high_cart_intent');
    if (w.wishlistCount > 0) reasons.push('high_wishlist');
    if (views >= 3) reasons.push('trending_views');
    if (!reasons.length) return null;
    const promoteScore = (pos?.position === 'advantage' ? 30 : 0) + addToCart * 12 + w.wishlistCount * 8 + views * 2;
    return { watchId: w.id, name: w.name, sku: w.sku, priceToman: price, stock, views, addToCart, wishlistCount: w.wishlistCount, diffPercent: pos?.diffPercent ?? null, reasons, promoteScore };
  }).filter((x): x is NonNullable<typeof x> => x !== null).sort((a, b) => b.promoteScore - a.promoteScore).slice(0, 20);

  return { conversionLeaks, promoteWinners };
}

export function analyzeContentAndSeoGaps(
  originalWatches: OriginalWatchForMarketing[],
  blogArticles: BlogRef[],
  missingWatches: MissingWatchRef[],
  assortmentGaps: AssortmentGapRow[]
) {
  const blogCorpus = blogArticles.map(a => normalizeDemandText(`${a.title} ${a.excerpt}`));
  const candidates = new Map<string, { normalizedKey: string; brand: string; model: string; referenceCode: string; priorityScore: number; demandSource: 'customer' | 'competitor' | 'both' }>();

  for (const m of missingWatches.slice(0, 20)) {
    candidates.set(m.normalizedKey, { normalizedKey: m.normalizedKey, brand: m.brand, model: m.modelLabel, referenceCode: m.referenceCode, priorityScore: m.demandScore * 5, demandSource: 'customer' });
  }
  for (const g of assortmentGaps.slice(0, 20)) {
    const existing = candidates.get(g.normalizedKey);
    if (existing) { existing.priorityScore += g.opportunityScore; existing.demandSource = 'both'; }
    else candidates.set(g.normalizedKey, { normalizedKey: g.normalizedKey, brand: g.brand, model: g.modelName, referenceCode: g.referenceCode, priorityScore: g.opportunityScore, demandSource: 'competitor' });
  }

  const contentOpportunities = Array.from(candidates.values()).filter(c => {
    const brandNorm = normalizeDemandText(c.brand), modelTokens = normalizeDemandText(c.model).split(/\s+/).filter(t => t.length >= 3 && t !== brandNorm);
    const refNorm = c.referenceCode.toLowerCase().replace(/[^a-z0-9]/g, '');
    return !blogCorpus.some(text => {
      const compactText = text.replace(/[^a-z0-9\u0600-\u06ff]/g, '');
      if (refNorm.length >= 5 && compactText.includes(refNorm)) return true;
      return brandNorm && text.includes(brandNorm) && modelTokens.some(tok => text.includes(tok));
    });
  }).map(c => ({
    ...c,
    suggestedTitleFa: `راهنمای خرید و تشخیص اصالت ${c.brand} ${c.model}`,
    suggestedTitleEn: `${c.brand} ${c.model} Buying & Authenticity Guide`,
    targetKeywordFa: `خرید ساعت اورجینال ${c.brand} ${c.model}`,
    targetKeywordEn: `buy original ${c.brand} ${c.model}`,
  })).sort((a, b) => b.priorityScore - a.priorityScore).slice(0, 15);

  const seoAudit = originalWatches.filter(w => w.status === 'published').map(w => {
    const missingFields: string[] = [];
    if (!w.metaTitle?.trim()) missingFields.push('metaTitle');
    if (!w.metaDescription?.trim()) missingFields.push('metaDescription');
    if (!w.imageUrl?.trim()) missingFields.push('imageUrl');
    if (w.description.trim().length < 80) missingFields.push('description');
    return missingFields.length ? { watchId: w.id, name: w.name, sku: w.sku, missingFields } : null;
  }).filter((x): x is NonNullable<typeof x> => x !== null).slice(0, 30);

  return { contentOpportunities, seoAudit };
}

export interface ActionPlanItem { priority: 'high' | 'medium'; area: 'pricing' | 'assortment' | 'conversion' | 'seo' | 'channels'; titleFa: string; titleEn: string; detailFa: string; detailEn: string; href: string }

export function buildActionPlan(args: {
  overpricedCount: number; assortmentGapCount: number; leakCount: number; seoIssueCount: number;
  contentGapCount: number; topGapModel?: string; topLeakId?: string; topLeakName?: string; topChannel?: string;
}): ActionPlanItem[] {
  const actions: ActionPlanItem[] = [];
  if (args.overpricedCount > 0) actions.push({ priority: 'high', area: 'pricing', titleFa: `بازنگری قیمت ${args.overpricedCount} ساعت گران‌تر از رقبا`, titleEn: `Reprice ${args.overpricedCount} overpriced original watch(es)`, detailFa: 'اختلاف قیمت بیشتر از ۳٪ بالاتر از میانگین رقبا نرخ تبدیل را کاهش می‌دهد.', detailEn: 'Watches priced >3% above competitor average risk losing buyers.', href: '/admin/marketing' });
  if (args.assortmentGapCount > 0) actions.push({ priority: 'high', area: 'assortment', titleFa: `تامین ${args.assortmentGapCount} مدل غایب موجود در رقبا`, titleEn: `Source ${args.assortmentGapCount} missing competitor bestseller(s)`, detailFa: args.topGapModel ? `بالاترین اولویت: ${args.topGapModel}` : 'از بخش شکاف محصولی پیش‌نویس اورجینال بسازید.', detailEn: args.topGapModel ? `Top gap: ${args.topGapModel}` : 'Create original drafts from the Assortment Gaps table.', href: '/admin/marketing' });
  if (args.leakCount > 0 && args.topLeakId) actions.push({ priority: 'high', area: 'conversion', titleFa: `رفع نشت تبدیل ${args.topLeakName || 'ساعت پربازدید'}`, titleEn: `Fix conversion leak on ${args.topLeakName || 'top watch'}`, detailFa: 'بازدید بالا بدون افزودن به سبد؛ موجودی، قیمت و سئو را بررسی کنید.', detailEn: 'High views without cart adds; inspect price, stock, and SEO.', href: `/admin/watches/new?id=${encodeURIComponent(args.topLeakId)}` });
  if (args.seoIssueCount > 0) actions.push({ priority: 'medium', area: 'seo', titleFa: `تکمیل سئوی ${args.seoIssueCount} محصول اورجینال`, titleEn: `Complete SEO metadata for ${args.seoIssueCount} original watch(es)`, detailFa: 'عنوان متا، توضیحات متا و توضیحات کامل برای جذب سرچ ارگانیک ضروری است.', detailEn: 'Add meta titles, descriptions, and richer copy for organic traffic.', href: '/admin/marketing' });
  if (args.contentGapCount > 0) actions.push({ priority: 'medium', area: 'seo', titleFa: `تولید ${args.contentGapCount} مقاله/پست راهنمای خرید`, titleEn: `Publish ${args.contentGapCount} buying & authenticity guide(s)`, detailFa: 'موضوعات پرتقاضا که هنوز در مجله AriWatch پوشش داده نشده‌اند.', detailEn: 'High-demand models not yet covered in the AriWatch blog.', href: '/admin/blog' });
  if (args.topChannel) actions.push({ priority: 'medium', area: 'channels', titleFa: `تقویت کمپین در کانال برتر (${args.topChannel})`, titleEn: `Scale UTM campaigns on top channel (${args.topChannel})`, detailFa: 'برای اندازه‌گیری دقیق فروش کمپین‌ها، لینک‌ها را با utm_campaign تگ کنید.', detailEn: 'Tag links with utm_campaign to measure paid and social ROI.', href: '/admin/marketing' });
  return actions.slice(0, 8);
}
