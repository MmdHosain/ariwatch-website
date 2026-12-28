import { callApi } from './api.mjs';

const competitorSignalSchema = {
  type: 'object',
  properties: {
    sourceName: { type: 'string', maxLength: 120, description: 'Competitor store, marketplace, or trend source name' },
    sourceType: {
      type: 'string',
      enum: ['competitor_store', 'marketplace', 'search_trend', 'social_trend', 'global_dealer'],
    },
    signalKind: {
      type: 'string',
      enum: ['competitor_bestseller', 'competitor_price', 'trending_keyword', 'social_buzz'],
    },
    brand: { type: 'string', maxLength: 80 },
    modelName: { type: 'string', maxLength: 200 },
    referenceCode: { type: 'string', maxLength: 80 },
    priceToman: { type: ['integer', 'null'], minimum: 1 },
    priceUsd: { type: ['number', 'null'], minimum: 0.01 },
    inStock: { type: 'boolean' },
    popularityScore: { type: 'integer', minimum: 1, maximum: 100 },
    url: { type: 'string' },
    notes: { type: 'string', maxLength: 1500 },
    observedAt: { type: 'string' },
  },
  required: ['sourceName', 'modelName'],
};

export const INTEL_TOOLS = [
  {
    name: 'get_demand_report',
    description: 'Get the Original Watch Demand Intelligence report (missing models, 20 market opportunities, restock priorities, brand gaps, and direct customer requests).',
    inputSchema: {
      type: 'object',
      properties: {
        days: { type: 'integer', minimum: 1, maximum: 365 },
      },
    },
  },
  {
    name: 'update_demand_request',
    description: 'Update status, adminNotes, or linkedWatchId of a customer original watch demand request.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        status: { type: 'string', enum: ['new', 'reviewing', 'sourcing', 'added', 'archived'] },
        adminNotes: { type: 'string', maxLength: 1000 },
        linkedWatchId: { type: ['string', 'null'] },
      },
      required: ['id'],
    },
  },
  {
    name: 'create_original_draft_from_demand',
    description: 'Create an unpublished original watch draft (category="original", status="draft") from a demand/market/competitor gap and automatically link matching requests.',
    inputSchema: {
      type: 'object',
      properties: {
        brand: { type: 'string', maxLength: 80 },
        modelQuery: { type: 'string', maxLength: 200 },
        referenceCode: { type: 'string', maxLength: 80 },
        description: { type: 'string', maxLength: 4500 },
        features: { type: 'string', maxLength: 4500 },
        approxUsdMsrp: { type: ['number', 'null'], minimum: 1 },
        requestIds: { type: 'array', items: { type: 'string' }, maxItems: 50 },
        normalizedKey: { type: 'string', maxLength: 160 },
      },
      required: ['modelQuery'],
    },
  },
  {
    name: 'get_marketing_report',
    description: 'Get the Multi-Source Marketing Intelligence & Competitor Analysis report.',
    inputSchema: {
      type: 'object',
      properties: {
        days: { type: 'integer', minimum: 1, maximum: 365 },
      },
    },
  },
  {
    name: 'list_competitor_signals',
    description: 'List tracked competitor and market trend signals (up to 500 most recent).',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'upsert_competitor_signals',
    description: 'Idempotently insert or update 1 to 200 competitor or market trend signals in bulk.',
    inputSchema: {
      type: 'object',
      properties: {
        signals: { type: 'array', items: competitorSignalSchema, minItems: 1, maxItems: 200 },
      },
      required: ['signals'],
    },
  },
  {
    name: 'delete_competitor_signal',
    description: 'Delete a tracked competitor or market trend signal by UUID.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string' } },
      required: ['id'],
    },
  },
];

export async function executeIntelTool(name, args = {}) {
  switch (name) {
    case 'get_demand_report': {
      const days = args.days === undefined || args.days === null ? 30 : Number(args.days);
      return callApi(`/api/admin/demand/report?days=${encodeURIComponent(String(days))}`);
    }
    case 'update_demand_request': {
      const { id, ...patch } = args;
      return callApi(`/api/admin/demand/requests/${encodeURIComponent(String(id || ''))}`, { method: 'PATCH', body: patch });
    }
    case 'create_original_draft_from_demand':
      return callApi('/api/admin/demand/create-draft', { method: 'POST', body: args });
    case 'get_marketing_report': {
      const days = args.days === undefined || args.days === null ? 30 : Number(args.days);
      return callApi(`/api/admin/marketing/report?days=${encodeURIComponent(String(days))}`);
    }
    case 'list_competitor_signals':
      return callApi('/api/admin/marketing/signals');
    case 'upsert_competitor_signals':
      return callApi('/api/admin/marketing/signals/bulk', { method: 'POST', body: args });
    case 'delete_competitor_signal':
      return callApi(`/api/admin/marketing/signals/${encodeURIComponent(String(args.id || ''))}`, { method: 'DELETE' });
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}
