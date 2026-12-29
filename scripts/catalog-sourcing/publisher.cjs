'use strict';

const MAX_COMPARISON_PRICE = 10_000_000_000;

async function readJsonSafe(res) {
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { raw: text };
  }
}

async function requestJson(url, options, transport) {
  const res = await transport(url, { ...options, signal: AbortSignal.timeout(60_000) });
  const data = await readJsonSafe(res);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} on ${options.method || 'GET'} ${url}: ${data.error || JSON.stringify(data)}`);
  }
  return data;
}

async function publishBulk(base, authHeaders, workbookBuffer, imagesZipBuffer, transport) {
  const form = new FormData();
  form.append(
    'workbook',
    new Blob([workbookBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    'workbook.xlsx'
  );
  form.append('images', new Blob([imagesZipBuffer], { type: 'application/zip' }), 'images.zip');

  const previewRes = await transport(`${base}/api/admin/catalog/import/preview`, {
    method: 'POST',
    headers: authHeaders,
    body: form,
    signal: AbortSignal.timeout(120_000),
  });
  const preview = await readJsonSafe(previewRes);
  if (!previewRes.ok) {
    throw new Error(`Bulk preview failed (HTTP ${previewRes.status}): ${preview.error || JSON.stringify(preview)}`);
  }
  if (!preview.canConfirm || (Array.isArray(preview.errors) && preview.errors.length > 0)) {
    throw new Error(`Bulk preview returned validation errors: ${JSON.stringify(preview.errors)}`);
  }

  return requestJson(`${base}/api/admin/catalog/import/${preview.id}/confirm`, {
    method: 'POST',
    headers: { ...authHeaders, 'Content-Type': 'application/json' },
  }, transport);
}

async function publishRest(base, authHeaders, items, status, transport) {
  const existingList = await requestJson(`${base}/api/watches?includeDrafts=true`, {
    method: 'GET',
    headers: authHeaders,
  }, transport);
  const bySku = new Map();
  for (const w of existingList) {
    if (w && w.sku) bySku.set(String(w.sku).toUpperCase(), w);
  }

  let created = 0;
  let updated = 0;
  for (const item of items) {
    const payload = {
      sku: item.sku,
      name: item.name,
      description: item.description,
      price: item.priceToman,
      imageUrl: item.sourceImageUrl,
      category: item.category,
      status: status || 'published',
      stockQuantity: item.stockQuantity,
      features: item.features,
      metaTitle: `${item.name} | Ariwatch`.slice(0, 160),
      metaDescription: `${item.name}. ${item.features}`.replace(/\s+/g, ' ').slice(0, 320),
    };
    const existing = bySku.get(item.sku.toUpperCase());
    if (existing) {
      await requestJson(`${base}/api/watches/${existing.id}`, {
        method: 'PUT',
        headers: { ...authHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }, transport);
      updated++;
    } else {
      await requestJson(`${base}/api/watches`, {
        method: 'POST',
        headers: { ...authHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }, transport);
      created++;
    }
  }
  return { imported: items.length, created, updated };
}

async function publishCatalog({
  apiUrl,
  agentKey,
  mode = 'bulk',
  status = 'published',
  workbookBuffer,
  imagesZipBuffer,
  items,
  transport = fetch,
}) {
  if (!agentKey || !String(agentKey).trim()) {
    throw new Error('Missing ARIWATCH_AGENT_KEY. Create a scoped staff_catalog key at /[lang]/admin/agent-keys.');
  }
  if (mode !== 'bulk' && mode !== 'rest') {
    throw new Error(`Invalid publish mode "${mode}". Use "bulk" or "rest".`);
  }

  const base = String(apiUrl || 'https://ariwatch.ir').replace(/\/+$/, '');
  const authHeaders = { Authorization: `Bearer ${String(agentKey).trim()}` };

  const importResult = mode === 'bulk'
    ? await publishBulk(base, authHeaders, workbookBuffer, imagesZipBuffer, transport)
    : await publishRest(base, authHeaders, items, status, transport);

  const watches = await requestJson(`${base}/api/watches?includeDrafts=true`, {
    method: 'GET',
    headers: authHeaders,
  }, transport);
  const idBySku = new Map();
  for (const w of watches) {
    if (w && w.sku) idBySku.set(String(w.sku).toUpperCase(), w.id);
  }

  let pricesRecorded = 0;
  const skippedPrices = [];

  for (const item of items) {
    const watchId = idBySku.get(item.sku.toUpperCase());
    if (!watchId) {
      skippedPrices.push({ sku: item.sku, reason: 'Watch ID not found after import' });
      continue;
    }
    for (const obs of item.comparisons || []) {
      if (!Number.isSafeInteger(obs.priceToman) || obs.priceToman <= 0 || obs.priceToman > MAX_COMPARISON_PRICE) {
        skippedPrices.push({ sku: item.sku, source: obs.source, reason: `Price out of /api/admin/prices range (${obs.priceToman})` });
        continue;
      }
      await requestJson(`${base}/api/admin/prices`, {
        method: 'POST',
        headers: { ...authHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          watchId,
          source: obs.source,
          url: obs.url,
          priceToman: obs.priceToman,
        }),
      }, transport);
      pricesRecorded++;
    }
  }

  return {
    importResult,
    watchesCount: watches.length,
    pricesRecorded,
    skippedPrices,
  };
}

module.exports = { publishCatalog };
