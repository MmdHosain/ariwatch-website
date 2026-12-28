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
    brand: { type: 'string', maxLength: 80, description: 'Canonical or Persian brand name (optional if detectable from modelName)' },
    modelName: { type: 'string', maxLength: 200, description: 'Model name, reference, or trending search keyword' },
    referenceCode: { type: 'string', maxLength: 80 },
    priceToman: { type: ['integer', 'null'], minimum: 1, description: 'Observed price in whole Iranian toman' },
    priceUsd: { type: ['number', 'null'], minimum: 0.01, description: 'Observed price in USD' },
    inStock: { type: 'boolean' },
    popularityScore: { type: 'integer', minimum: 1, maximum: 100 },
    url: { type: 'string', description: 'Optional HTTPS product or trend URL' },
    notes: { type: 'string', maxLength: 1500 },
    observedAt: { type: 'string', description: 'Optional ISO 8601 timestamp (must not be in the future)' },
  },
  required: ['sourceName', 'modelName'],
};

export const INTEL_MCP_TOOLS = [
  {
    name: 'get_demand_report',
    description: 'Get the Original Watch Demand Intelligence report (missing models, 20 market opportunities, restock priorities, brand gaps, and direct customer requests).',
    inputSchema: {
      type: 'object',
      properties: {
        days: { type: 'integer', minimum: 1, maximum: 365, description: 'Lookback window in days (default 30)' },
      },
    },
  },
  {
    name: 'update_demand_request',
    description: 'Update status, adminNotes, or linkedWatchId of a customer original watch demand request.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Demand request UUID' },
        status: { type: 'string', enum: ['new', 'reviewing', 'sourcing', 'added', 'archived'] },
        adminNotes: { type: 'string', maxLength: 1000 },
        linkedWatchId: { type: ['string', 'null'], description: 'Watch UUID to link, or null to unlink' },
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
        modelQuery: { type: 'string', maxLength: 200, description: 'Model name or title' },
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
    description: 'Get the Multi-Source Marketing Intelligence & Competitor Analysis report (price positioning, competitor assortment gaps, scorecards, channels, UTM campaigns, conversion leaks, promote winners, content/SEO gaps, and weekly action plan).',
    inputSchema: {
      type: 'object',
      properties: {
        days: { type: 'integer', minimum: 1, maximum: 365, description: 'Lookback window in days (default 30)' },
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
        signals: {
          type: 'array',
          items: competitorSignalSchema,
          minItems: 1,
          maxItems: 200,
        },
      },
      required: ['signals'],
    },
  },
  {
    name: 'delete_competitor_signal',
    description: 'Delete a tracked competitor or market trend signal by UUID.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Signal UUID' },
      },
      required: ['id'],
    },
  },
];
