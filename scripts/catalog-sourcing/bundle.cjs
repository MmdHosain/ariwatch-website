'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const writeExcelFile = require('../../backend/node_modules/write-excel-file/node').default;
const { zipSync } = require('../../backend/node_modules/fflate');

const CATALOG_HEADERS = [
  'sku',
  'name',
  'description',
  'priceToman',
  'category',
  'stockQuantity',
  'features',
  'imageFilename',
  'imageUrl',
  'salePriceToman',
  'saleStartsAt',
  'saleEndsAt',
];

const cell = value => ({
  fontFamily: 'Arial',
  fontSize: 10,
  height: 24,
  alignVertical: 'center',
  ...(typeof value === 'number'
    ? { value, type: Number, format: '#,##0', align: 'right' }
    : { value: String(value ?? '').slice(0, 32767), type: String, format: '@', align: 'left' }),
});

const heading = titles => titles.map(value => ({
  value,
  type: String,
  fontFamily: 'Arial',
  fontSize: 10,
  height: 32,
  align: 'center',
  alignVertical: 'center',
  fontWeight: 'bold',
  backgroundColor: '#202020',
  textColor: '#ffffff',
  wrap: true,
}));

async function buildWorkbookBuffer(items) {
  const rows = items.map(item => [
    item.sku,
    item.name,
    item.description,
    item.priceToman,
    item.category,
    item.stockQuantity,
    item.features,
    item.imageFilename,
    '',
    '',
    '',
    '',
  ].map(cell));
  const data = [heading(CATALOG_HEADERS), ...rows];
  return writeExcelFile(data, {
    sheet: 'Products',
    stickyRowsCount: 1,
    stickyColumnsCount: 1,
    showGridLines: false,
    columns: [24, 38, 48, 18, 14, 14, 48, 28, 18, 18, 24, 24].map(width => ({ width })),
  }).toBuffer();
}

function buildImagesZipBuffer(items) {
  const entries = Object.create(null);
  for (const item of items) {
    if (!item.imageBytes || !item.imageFilename) {
      throw new Error(`Missing imageBytes or imageFilename for ${item.sku}`);
    }
    entries[item.imageFilename] = new Uint8Array(item.imageBytes);
  }
  return Buffer.from(zipSync(entries, { level: 0 }));
}

function fmt(num) {
  if (num === null || num === undefined || !Number.isFinite(Number(num))) return '—';
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Math.round(Number(num)));
}

function buildMarkdownReport(meta, items) {
  const { fx, marginPercent, roundTo, seedPath, apiUrl } = meta;
  const escapeCell = text => String(text || '').replaceAll('|', '\\|');
  const lines = [
    '# گزارش استخراج، تطبیق ارز و مقایسه قیمت محصولات اورجینال',
    '',
    `- **زمان دریافت نرخ:** \`${fx.fetchedAt}\``,
    `- **منبع اصلی نرخ:** \`${fx.primarySource}\``,
    `- **دلار آزاد (TGJU):** ${fmt(fx.benchmarks.tgjuUsdToman)} تومان`,
    `- **تتر (Wallex USDTTMN):** ${fmt(fx.benchmarks.wallexUsdtToman)} تومان`,
    `- **نرخ مبنای محاسبه (USD):** ${fmt(fx.ratesToman.USD)} تومان`,
    fx.ratesToman.EUR ? `- **یورو (EUR):** ${fmt(fx.ratesToman.EUR)} تومان` : null,
    fx.ratesToman.CHF ? `- **فرانک سوئیس (CHF):** ${fmt(fx.ratesToman.CHF)} تومان` : null,
    `- **حاشیه سود / مارکاپ:** ${marginPercent}%`,
    `- **رندسازی قیمت:** نزدیک‌ترین ${fmt(roundTo)} تومان`,
    `- **تعداد کل محصولات:** ${items.length}`,
    '',
    '## جدول مقایسه قیمت',
    '',
    '| SKU | مدل | MSRP رسمی (USD) | دیلر جهانی (USD) | قیمت AriWatch (تومان) | معادل دیلر (تومان) | بنچمارک تتر (تومان) | اختلاف با دیلر | تصویر |',
    '| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :---: |',
  ].filter(line => line !== null);

  for (const item of items) {
    const diff = item.dealerDiffPercent === null ? '—' : `${item.dealerDiffPercent > 0 ? '+' : ''}${item.dealerDiffPercent}%`;
    const imgStatus = item.imageBytes && item.imageBytes.length > 0 ? `OK (${Math.round(item.imageBytes.length / 1024)} KB)` : 'MISSING';
    lines.push(
      `| \`${item.sku}\` | ${escapeCell(item.name)} | $${fmt(item.retailUsd)} | ${item.dealerUsd ? `$${fmt(item.dealerUsd)}` : '—'} | **${fmt(item.priceToman)}** | ${fmt(item.dealerToman)} | ${fmt(item.usdtBenchmarkToman)} | ${diff} | ${imgStatus} |`
    );
  }

  lines.push(
    '',
    '## دستور انتشار مستقیم روی سایت زنده',
    '',
    '```powershell',
    `$env:ARIWATCH_AGENT_KEY="aw_agent_YOUR_KEY_HERE"`,
    `node scripts/catalog-sourcing/run.cjs --seed ${seedPath} --publish --api-url ${apiUrl || 'https://ariwatch.ir'}`,
    '```',
    '',
    'یا به‌صورت دستی فایل‌های `workbook.xlsx` و `images.zip` را در پنل ادمین (`/[lang]/admin/import`) بارگذاری کنید.'
  );
  return `${lines.join('\n')}\n`;
}

async function writeBundleOutputs(outDir, meta, items) {
  const imagesDir = path.join(outDir, 'images');
  await fs.mkdir(imagesDir, { recursive: true });

  const workbookBuffer = await buildWorkbookBuffer(items);
  const imagesZipBuffer = buildImagesZipBuffer(items);
  const reportMd = buildMarkdownReport(meta, items);
  const serializableItems = items.map(({ imageBytes, ...rest }) => ({
    ...rest,
    imageBytesLength: imageBytes ? imageBytes.length : 0,
  }));
  const reportJson = JSON.stringify({ meta, items: serializableItems }, null, 2);

  await Promise.all([
    fs.writeFile(path.join(outDir, 'workbook.xlsx'), workbookBuffer),
    fs.writeFile(path.join(outDir, 'images.zip'), imagesZipBuffer),
    fs.writeFile(path.join(outDir, 'report.md'), reportMd, 'utf8'),
    fs.writeFile(path.join(outDir, 'report.json'), reportJson, 'utf8'),
    ...items.map(item => fs.writeFile(path.join(imagesDir, item.imageFilename), item.imageBytes)),
  ]);

  return { workbookBuffer, imagesZipBuffer, reportMd, outDir };
}

module.exports = {
  CATALOG_HEADERS,
  buildWorkbookBuffer,
  buildImagesZipBuffer,
  buildMarkdownReport,
  writeBundleOutputs,
};
