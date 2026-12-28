import type { MarketingIntelligenceReport } from '../components/admin/marketing/types';

export function buildMarketingMarkdownReport(report: MarketingIntelligenceReport, fa: boolean): string {
  const s = report.summary;
  const lines: string[] = [];
  if (fa) {
    lines.push(`# گزارش مدیریتی هوش بازاریابی و تحلیل رقبا — AriWatch`);
    lines.push(``);
    lines.push(`- **بازه:** ${report.range.days} روز اخیر (${report.range.from.slice(0, 10)} تا ${report.range.to.slice(0, 10)})`);
    lines.push(`- **گران‌تر از رقبا:** ${s.overpricedCount} | **مزیت قیمتی:** ${s.priceAdvantageCount}`);
    lines.push(`- **شکاف محصولی با رقبا:** ${s.assortmentGapCount} | **نشت تبدیل اورجینال:** ${s.conversionLeakCount}`);
    lines.push(`- **فرصت محتوا و سئو:** ${s.contentGapCount} | **مشکل سئو:** ${s.seoIssueCount}`);
    lines.push(``);
    lines.push(`## برنامه اقدام اولویت‌بندی‌شده`);
    for (const a of report.actionPlan) lines.push(`- **[${a.priority}] ${a.titleFa}** — ${a.detailFa}`);
    if (!report.actionPlan.length) lines.push(`- اقدام فوری شناسایی نشد.`);
    lines.push(``);
    lines.push(`## مقایسه قیمت با رقبا`);
    lines.push(`| محصول | قیمت ما (تومان) | میانگین رقبا | اختلاف | وضعیت |`);
    lines.push(`|---|---:|---:|---:|---|`);
    for (const p of report.competitors.pricePositioning) {
      lines.push(`| ${p.name} | ${p.ourPriceToman.toLocaleString('en-US')} | ${p.avgCompetitorToman.toLocaleString('en-US')} | ${p.diffPercent}% | ${p.position} |`);
    }
    lines.push(``);
    lines.push(`## شکاف محصولی با رقبا (مدل‌هایی که رقبا دارند و ما نداریم)`);
    for (const g of report.competitors.assortmentGaps.slice(0, 25)) {
      lines.push(`- **[${g.opportunityScore}] ${g.brand} ${g.modelName}** ${g.referenceCode ? `(\`${g.referenceCode}\`)` : ''} — منابع: ${g.sources.map(x => x.sourceName).join(', ')}`);
    }
    lines.push(``);
    lines.push(`## فرصت‌های محتوا و سئو`);
    for (const c of report.contentOpportunities.slice(0, 15)) {
      lines.push(`- **${c.suggestedTitleFa}** — کلمه کلیدی: \`${c.targetKeywordFa}\``);
    }
  } else {
    lines.push(`# AriWatch Executive Marketing & Competitor Analysis Report`);
    lines.push(``);
    lines.push(`- **Range:** Last ${report.range.days} days (${report.range.from.slice(0, 10)} to ${report.range.to.slice(0, 10)})`);
    lines.push(`- **Overpriced:** ${s.overpricedCount} | **Price Advantage:** ${s.priceAdvantageCount}`);
    lines.push(`- **Competitor Assortment Gaps:** ${s.assortmentGapCount} | **Conversion Leaks:** ${s.conversionLeakCount}`);
    lines.push(`- **Content Gaps:** ${s.contentGapCount} | **SEO Issues:** ${s.seoIssueCount}`);
    lines.push(``);
    lines.push(`## Prioritized Action Plan`);
    for (const a of report.actionPlan) lines.push(`- **[${a.priority}] ${a.titleEn}** — ${a.detailEn}`);
    lines.push(``);
    lines.push(`## Competitor Price Positioning`);
    lines.push(`| Watch | Our Price (IRT) | Avg Competitor | Diff % | Status |`);
    lines.push(`|---|---:|---:|---:|---|`);
    for (const p of report.competitors.pricePositioning) {
      lines.push(`| ${p.name} | ${p.ourPriceToman.toLocaleString('en-US')} | ${p.avgCompetitorToman.toLocaleString('en-US')} | ${p.diffPercent}% | ${p.position} |`);
    }
    lines.push(``);
    lines.push(`## Competitor Assortment Gaps`);
    for (const g of report.competitors.assortmentGaps.slice(0, 25)) {
      lines.push(`- **[${g.opportunityScore}] ${g.brand} ${g.modelName}** ${g.referenceCode ? `(\`${g.referenceCode}\`)` : ''} — Sources: ${g.sources.map(x => x.sourceName).join(', ')}`);
    }
    lines.push(``);
    lines.push(`## Content & SEO Opportunities`);
    for (const c of report.contentOpportunities.slice(0, 15)) {
      lines.push(`- **${c.suggestedTitleEn}** — Keyword: \`${c.targetKeywordEn}\``);
    }
  }
  return lines.join('\n') + '\n';
}
