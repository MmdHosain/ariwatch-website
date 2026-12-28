import { callApi } from './api.mjs';
import { INTEL_TOOLS, executeIntelTool } from './intelTools.mjs';

export const MCP_INSTRUCTIONS = [
  'You are connected to the Ariwatch Catalog MCP server with scoped staff_catalog permissions.',
  'Allowed actions: inspect, create, update, and delete watch products and variants, manage stock and sale pricing, list or record competitive prices, inspect original watch demand reports, manage customer demand requests, create original drafts from demand or competitor gaps, inspect marketing intelligence reports, and manage multi-source competitor signals.',
  'Denied: orders, customers, store settings, discount codes, blog posts, users, and agent API keys are not accessible here.',
  'Currency rule: all monetary fields (price, salePrice, variants[].price, priceToman) MUST be whole Iranian toman (not rial).',
  'Before creating a new watch, call list_watches first to avoid duplicates and to match existing store language, naming, SKU style, and features formatting.',
  'Sale pricing rule: setting salePrice requires salePrice < price AND both saleStartsAt and saleEndsAt as ISO 8601 timestamps with saleStartsAt < saleEndsAt. To clear a sale, set salePrice, saleStartsAt, and saleEndsAt to null.',
  'Variant updates: passing variants to update_watch replaces the entire variant list for that watch. Always call get_watch first and preserve existing variants (including their id) unless intentionally removing them.',
  'Images: imageUrl must be an existing reachable https:// or http:// image URL (or a valid site media path such as /media/catalog/...).',
].join(' ');

const variantSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', description: 'Optional UUID (leave empty when creating a new variant; preserve existing id when updating)' },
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
  price: { type: ['integer', 'null'], minimum: 1, description: 'Regular price in whole Iranian toman (optional/null for drafts)' },
  imageUrl: { type: 'string', description: 'Product image URL (https://..., http://..., or valid site media path like /media/catalog/...; optional for drafts)' },
  category: { type: 'string', enum: ['original', 'highcopy', 'custom'] },
  status: { type: 'string', enum: ['draft', 'published'], description: 'Publication status (draft hides product from storefront and allows omitting price/image)' },
  stockQuantity: { type: 'integer', minimum: 0, maximum: 1000000 },
  sku: { type: ['string', 'null'], description: 'Optional unique product SKU' },
  features: { type: 'string', maxLength: 5000, description: 'Specifications / features text' },
  metaTitle: { type: 'string', maxLength: 160 },
  metaDescription: { type: 'string', maxLength: 320 },
  salePrice: {
    type: ['integer', 'null'],
    minimum: 1,
    description: 'Discounted price in toman (< price). Requires both saleStartsAt and saleEndsAt; set all three to null to clear a sale.',
  },
  saleStartsAt: { type: ['string', 'null'], description: 'ISO 8601 start timestamp (required when salePrice is set; must precede saleEndsAt)' },
  saleEndsAt: { type: ['string', 'null'], description: 'ISO 8601 end timestamp (required when salePrice is set; must follow saleStartsAt)' },
  variants: {
    type: 'array',
    items: variantSchema,
    maxItems: 30,
    description: 'Product variants. Note: passing variants to update_watch replaces the entire variant list; fetch existing variants with get_watch first.',
  },
};

const CATALOG_TOOLS = [
  {
    name: 'verify_agent_access',
    description: 'Verify the configured agent API key and inspect its identity and role.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'list_watches',
    description: 'List or search watches in the Ariwatch catalog (includes drafts by default).',
    inputSchema: {
      type: 'object',
      properties: {
        q: { type: 'string', maxLength: 100, description: 'Optional search query' },
        includeDrafts: { type: 'boolean', description: 'Include draft watches (defaults to true)' },
        status: { type: 'string', enum: ['draft', 'published', 'all'], description: 'Optional publication status filter' },
      },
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
      required: ['name', 'description'],
    },
  },
  {
    name: 'update_watch',
    description: 'Update an existing watch (partial fields supported: price, stockQuantity, salePrice with dates, variants, etc.). Passing variants replaces all variants.',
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

export const TOOLS = [...CATALOG_TOOLS, ...INTEL_TOOLS];

export async function executeTool(name, args = {}) {
  switch (name) {
    case 'verify_agent_access':
      return callApi('/api/auth/me');
    case 'list_watches': {
      const params = new URLSearchParams();
      if (args.q) params.set('q', String(args.q));
      if (args.status === 'draft' || args.status === 'published') {
        params.set('status', args.status);
      } else if (args.includeDrafts !== false) {
        params.set('includeDrafts', 'true');
      }
      const qs = params.toString() ? `?${params.toString()}` : '';
      return callApi(`/api/watches${qs}`);
    }
    case 'get_watch':
      return callApi(`/api/watches/${encodeURIComponent(String(args.id || ''))}?includeDrafts=true`);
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
      return executeIntelTool(name, args);
  }
}
