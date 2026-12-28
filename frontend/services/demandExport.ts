import type { DemandReport } from '../components/admin/demand/types';

export function buildDemandMarkdownReport(report: DemandReport, fa: boolean): string {
  const s = report.summary;
  const lines: string[] = [];
  if (fa) {
    lines.push(`# گزارش تقاضا و تکمیل کاتالوگ ساعت‌های اورجینال AriWatch`);
    lines.push(``);
    lines.push(`- **بازه گزارش:** ${report.range.days} روز اخیر (${report.range.from.slice(0, 10)} تا ${report.range.to.slice(0, 10)})`);
    lines.push(`- **جست‌وجوهای بدون نتیجه اورجینال:** ${s.unmetSearchCount} از ${s.totalSearchCount} (${s.zeroResultRate}%)`);
    lines.push(`- **درخواست‌های باز مشتریان:** ${s.openRequestCount}`);
    lines.push(`- **کاتالوگ اورجینال:** ${s.originalCatalogCount} منتشرشده / ${s.originalDraftCount} پیش‌نویس`);
    lines.push(`- **ساعت‌های اورجینال ناموجود:** ${s.outOfStockOriginalCount}`);
    lines.push(`- **فرصت‌های غایب بازار:** ${s.marketGapCount}`);
    lines.push(``);
    lines.push(`## ۱. مدل‌های غایب (تقاضای واقعی مشتریان)`);
    lines.push(`| امتیاز | برند | مدل / رفرنس | سرچ بی‌نتیجه | درخواست مستقیم | کانسیرژ | میانگین بودجه (تومان) | وضعیت |`);
    lines.push(`|---:|---|---|---:|---:|---:|---:|---|`);
    for (const m of report.missingWatches.slice(0, 30)) {
      lines.push(`| ${m.demandScore} | ${m.brand} | ${m.modelLabel}${m.referenceCode ? ` (${m.referenceCode})` : ''} | ${m.zeroResultSearches} | ${m.directRequests} | ${m.conciergeRequests} | ${m.avgBudgetToman ? m.avgBudgetToman.toLocaleString('en-US') : '—'} | ${m.status} |`);
    }
    if (!report.missingWatches.length) lines.push(`| — | — | موردی ثبت نشده است | 0 | 0 | 0 | — | — |`);
    lines.push(``);
    lines.push(`## ۲. فرصت‌های کلیدی بازار (غایب در کاتالوگ)`);
    lines.push(`| امتیاز | برند | مدل | رفرنس | MSRP تقریبی ($) | دلیل تقاضا |`);
    lines.push(`|---:|---|---|---|---:|---|`);
    for (const o of report.marketOpportunities.filter(x => x.catalogStatus === 'missing').slice(0, 20)) {
      lines.push(`| ${o.priorityScore} | ${o.brand} | ${o.modelNameFa} | \`${o.reference}\` | $${o.approxUsdMsrp.toLocaleString('en-US')} | ${o.demandReasonFa} |`);
    }
    lines.push(``);
    lines.push(`## ۳. اولویت تامین مجدد اورجینال`);
    for (const r of report.restockPriorities.slice(0, 20)) {
      lines.push(`- **${r.name}** — موجودی: ${r.effectiveStock} | خبرم‌کن: ${r.pendingStockAlerts} | علاقه‌مندی: ${r.wishlistCount} | بازدید: ${r.views}`);
    }
    if (!report.restockPriorities.length) lines.push(`- موردی یافت نشد.`);
    lines.push(``);
    lines.push(`## ۴. شکاف پوشش برندها`);
    lines.push(`| برند | منتشرشده اورجینال | پیش‌نویس | سرچ بی‌نتیجه | درخواست مستقیم | امتیاز شکاف |`);
    lines.push(`|---|---:|---:|---:|---:|---:|`);
    for (const b of report.brandGaps.slice(0, 20)) {
      lines.push(`| ${b.brand} | ${b.originalPublishedCount} | ${b.originalDraftCount} | ${b.zeroResultSearches} | ${b.directRequests} | ${b.gapScore} |`);
    }
  } else {
    lines.push(`# AriWatch Original Watch Demand & Sourcing Report`);
    lines.push(``);
    lines.push(`- **Range:** Last ${report.range.days} days (${report.range.from.slice(0, 10)} to ${report.range.to.slice(0, 10)})`);
    lines.push(`- **Zero-original searches:** ${s.unmetSearchCount} / ${s.totalSearchCount} (${s.zeroResultRate}%)`);
    lines.push(`- **Open requests:** ${s.openRequestCount}`);
    lines.push(`- **Original catalog:** ${s.originalCatalogCount} published / ${s.originalDraftCount} drafts`);
    lines.push(`- **Out-of-stock originals:** ${s.outOfStockOriginalCount}`);
    lines.push(`- **Missing market opportunities:** ${s.marketGapCount}`);
    lines.push(``);
    lines.push(`## 1. Missing Watches (Customer Demand)`);
    lines.push(`| Score | Brand | Model / Ref | Zero Searches | Direct Req | Concierge | Avg Budget (Toman) | Status |`);
    lines.push(`|---:|---|---|---:|---:|---:|---:|---|`);
    for (const m of report.missingWatches.slice(0, 30)) {
      lines.push(`| ${m.demandScore} | ${m.brand} | ${m.modelLabel}${m.referenceCode ? ` (${m.referenceCode})` : ''} | ${m.zeroResultSearches} | ${m.directRequests} | ${m.conciergeRequests} | ${m.avgBudgetToman ? m.avgBudgetToman.toLocaleString('en-US') : '—'} | ${m.status} |`);
    }
    lines.push(``);
    lines.push(`## 2. Top Missing Market Opportunities`);
    for (const o of report.marketOpportunities.filter(x => x.catalogStatus === 'missing').slice(0, 20)) {
      lines.push(`- **[${o.priorityScore}] ${o.brand} ${o.modelNameEn}** (\`${o.reference}\`, ~$${o.approxUsdMsrp.toLocaleString('en-US')}) — ${o.demandReasonEn}`);
    }
    lines.push(``);
    lines.push(`## 3. Restock Priorities`);
    for (const r of report.restockPriorities.slice(0, 20)) {
      lines.push(`- **${r.name}** — Stock: ${r.effectiveStock} | Alerts: ${r.pendingStockAlerts} | Wishlists: ${r.wishlistCount} | Views: ${r.views}`);
    }
    lines.push(``);
    lines.push(`## 4. Brand Coverage Gaps`);
    for (const b of report.brandGaps.slice(0, 20)) {
      lines.push(`- **${b.brand}**: ${b.originalPublishedCount} published, ${b.originalDraftCount} draft, ${b.zeroResultSearches} zero searches, ${b.directRequests} requests (Gap: ${b.gapScore})`);
    }
  }
  return lines.join('\n') + '\n';
}

function makeSku(brand: string, reference: string): string {
  const b = brand.toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '') || 'ORIGINAL';
  const r = reference.toUpperCase().replace(/[^A-Z0-9.\-]+/g, '').replace(/^-|-$/g, '') || 'REF';
  return `${b}-${r}`;
}

export function buildSourcingSeedJson(report: DemandReport): string {
  const missingMarket = report.marketOpportunities.filter(m => m.catalogStatus === 'missing');
  const watches = missingMarket.map(item => ({
    brand: item.brand,
    reference: item.reference,
    sku: makeSku(item.brand, item.reference),
    name: `${item.modelNameFa} | ${item.brand} ${item.modelNameEn}`,
    category: 'original',
    stockQuantity: 2,
    officialUrl: item.officialUrl,
    descriptionFa: `ساعت اورجینال ${item.modelNameFa} (رفرنس ${item.reference}). ${item.demandReasonFa}. عرضه با ضمانت اصالت AriWatch.`,
    descriptionEn: `Original ${item.brand} ${item.modelNameEn} (Ref. ${item.reference}). ${item.demandReasonEn}.`,
    features: `برند: ${item.brand}\nرفرنس: ${item.reference}\nدسته: اورجینال\nقیمت رسمی تقریبی: $${item.approxUsdMsrp.toLocaleString('en-US')}`,
  }));

  return JSON.stringify({
    brand: 'Mixed Original Opportunities',
    description: `Generated from AriWatch Original Watch Demand Report (${report.range.to.slice(0, 10)})`,
    watches,
  }, null, 2);
}

export function triggerTextDownload(filename: string, content: string, mimeType: string): void {
  if (typeof window === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
