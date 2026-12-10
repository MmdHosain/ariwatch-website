import { callApi } from './api.mjs';

const variantSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', description: 'Optional UUID (leave empty when creating a new variant)' },
    sku: { type: 'string', description: 'Unique variant SKU (uppercase alphanumeric/hyphens)' },
    label: { type: 'string', description: 'Variant display label, e.g. Black Dial 40mm' },
    color: { type: 'string', description: 'Optional color name' },
    price: { type: 'integer', minimum: 1, description: 'Whole price in Iranian toman' },
    stockQuantity: { type: 'integer', minimum: 0, maximum: 1000000 },
  },
  required: ['sku', 'label', 'price'],
};

const watchFields = {
  name: { type: 'string', maxLength: 255, description: 'Watch name' },
  description: { type: 'string', maxLength: 5000, description: 'Watch description' },
  price: { type: 'integer', minimum: 1, description: 'Regular price in whole Iranian toman' },
  imageUrl: { type: 'string', description: 'Product image URL (https://... or /resourses/...)' },
  category: { type: 'string', enum: ['original', 'highcopy', 'custom'] },
  stockQuantity: { type: 'integer', minimum: 0, maximum: 1000000 },
  sku: { type: ['string', 'null'], description: 'Optional unique product SKU' },
  features: { type: 'string', maxLength: 5000, description: 'Specifications / features text' },
  metaTitle: { type: 'string', maxLength: 160 },
  metaDescription: { type: 'string', maxLength: 320 },
  salePrice: { type: ['integer', 'null'], minimum: 1, description: 'Discounted price in toman (< price)' },
  saleStartsAt: { type: ['string', 'null'], description: 'ISO 8601 start timestamp' },
  saleEndsAt: { type: ['string', 'null'], description: 'ISO 8601 end timestamp' },
  variants: { type: 'array', items: variantSchema, maxItems: 30 },
};

export const TOOLS = [
  {
    name: 'verify_agent_access',
    description: 'Verify the configured ARIWATCH_AGENT_KEY and inspect its identity and role.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'list_watches',
    description: 'List or search watches in the Ariwatch catalog.',
    inputSchema: {
      type: 'object',
      properties: { q: { type: 'string', maxLength: 100, description: 'Optional search query' } },
    },
  },
  {
    name: 'get_watch',
    description: 'Get full details of a single watch by UUID.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Watch UUID' } },
      required: ['id'],
    },
  },
  {
    name: 'create_watch',
    description: 'Add a new watch product to the Ariwatch catalog (prices are whole Iranian toman).',
    inputSchema: {
      type: 'object',
      properties: watchFields,
      required: ['name', 'description', 'price', 'imageUrl'],
    },
  },
  {
    name: 'update_watch',
    description: 'Update an existing watch (partial fields supported: price, stockQuantity, salePrice, variants, etc.).',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Watch UUID to update' },
        ...watchFields,
      },
      required: ['id'],
    },
  },
  {
    name: 'delete_watch',
    description: 'Delete a watch by UUID (rejected if part of an active order).',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Watch UUID to delete' } },
      required: ['id'],
    },
  },
  {
    name: 'list_competitive_prices',
    description: 'List tracked competitor prices across the catalog.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'add_competitive_price',
    description: 'Record a manual competitor price observation for a watch.',
    inputSchema: {
      type: 'object',
      properties: {
        watchId: { type: 'string', description: 'Watch UUID' },
        source: { type: 'string', maxLength: 120, description: 'Competitor store name' },
        url: { type: 'string', description: 'HTTPS product URL on competitor site' },
        priceToman: { type: 'integer', minimum: 1, description: 'Competitor price in whole toman' },
      },
      required: ['watchId', 'source', 'url', 'priceToman'],
    },
  },
];

export async function executeTool(name, args = {}) {
  switch (name) {
    case 'verify_agent_access':
      return callApi('/api/auth/me');
    case 'list_watches': {
      const qs = args.q ? `?q=${encodeURIComponent(String(args.q))}` : '';
      return callApi(`/api/watches${qs}`);
    }
    case 'get_watch':
      return callApi(`/api/watches/${encodeURIComponent(String(args.id || ''))}`);
    case 'create_watch':
      return callApi('/api/watches', { method: 'POST', body: args });
    case 'update_watch': {
      const { id, ...patch } = args;
      return callApi(`/api/watches/${encodeURIComponent(String(id || ''))}`, { method: 'PUT', body: patch });
    }
    case 'delete_watch':
      return callApi(`/api/watches/${encodeURIComponent(String(args.id || ''))}`, { method: 'DELETE' });
    case 'list_competitive_prices':
      return callApi('/api/admin/prices');
    case 'add_competitive_price':
      return callApi('/api/admin/prices', { method: 'POST', body: args });
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}
