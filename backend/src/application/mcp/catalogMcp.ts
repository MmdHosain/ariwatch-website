import { User } from '../../domain/entities/User';
import { Watch } from '../../domain/entities/Watch';
import type { DbClient } from '../../domain/ports/Database';
import { WatchRepository } from '../../domain/repositories/WatchRepository';
import { searchCatalog } from '../catalog/search';
import { watchData } from '../catalog/watchValidation';
import { DemandService } from '../demand/DemandService';
import { HttpError } from '../errors';
import { IntegrationService } from '../integrations/IntegrationService';
import { MarketingService } from '../marketing/MarketingService';
import { CreateWatchUseCase } from '../use-cases/CreateWatch';
import { DeleteWatchUseCase } from '../use-cases/DeleteWatch';
import { GetWatchByIdUseCase } from '../use-cases/GetWatchById';
import { GetWatchesUseCase } from '../use-cases/GetWatches';
import { UpdateWatchUseCase } from '../use-cases/UpdateWatch';
import { uuid } from '../validation';
import { MCP_INSTRUCTIONS, MCP_SERVER_INFO, MCP_TOOLS } from './catalogMcpSchema';

export { MCP_INSTRUCTIONS, MCP_SERVER_INFO, MCP_TOOLS };

export interface CatalogMcpDeps {
  user: User;
  catalog: WatchRepository;
  integrations: IntegrationService;
  db: DbClient;
}

function parseDays(raw: unknown): number {
  if (raw === undefined || raw === null || raw === '') return 30;
  const days = Number(raw);
  if (!Number.isFinite(days) || days < 1 || days > 365) {
    throw new HttpError(400, 'days must be a number between 1 and 365');
  }
  return days;
}

type JsonRpcId = string | number | null;

export interface JsonRpcResponse {
  jsonrpc: '2.0';
  id: JsonRpcId;
  result?: unknown;
  error?: { code: number; message: string };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isValidRequestId(value: unknown): value is string | number {
  return typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value));
}

function jsonRpcError(id: JsonRpcId, code: number, message: string): JsonRpcResponse {
  return { jsonrpc: '2.0', id, error: { code, message } };
}

function negotiateProtocolVersion(requested: unknown): string {
  const supported = ['2025-06-18', '2025-03-26', '2024-11-05'];
  return typeof requested === 'string' && supported.includes(requested) ? requested : '2025-03-26';
}

async function listWatches(args: Record<string, unknown>, catalog: WatchRepository) {
  let query = '';
  if (args.q !== undefined && args.q !== null) {
    if (typeof args.q !== 'string' || args.q.length > 100) {
      throw new HttpError(400, 'Search must contain at most 100 characters');
    }
    query = args.q;
  }
  const status = args.status;
  if (status !== undefined && status !== 'draft' && status !== 'published' && status !== 'all') {
    throw new HttpError(400, 'Invalid status filter');
  }
  const includeDrafts = status === 'published' ? false : args.includeDrafts !== false;
  const watches = await new GetWatchesUseCase(catalog).execute({ includeDrafts });
  const filtered = status === 'draft' || status === 'published' ? watches.filter(w => w.status === status) : watches;
  return searchCatalog(filtered, query);
}

async function executeTool(name: string, args: Record<string, unknown>, deps: CatalogMcpDeps): Promise<unknown> {
  switch (name) {
    case 'verify_agent_access':
      return { user: deps.user };
    case 'list_watches':
      return listWatches(args, deps.catalog);
    case 'get_watch': {
      const watch = await new GetWatchByIdUseCase(deps.catalog).execute(uuid(args.id), { includeDrafts: true });
      if (!watch) throw new HttpError(404, 'Watch not found');
      return watch;
    }
    case 'create_watch':
      return new CreateWatchUseCase(deps.catalog).execute(watchData(args) as Omit<Watch, 'id'>);
    case 'update_watch': {
      const { id, ...patch } = args;
      const watch = await new UpdateWatchUseCase(deps.catalog).execute(
        uuid(id),
        watchData(patch, true) as Partial<Omit<Watch, 'id'>>,
      );
      if (!watch) throw new HttpError(404, 'Watch not found');
      return watch;
    }
    case 'delete_watch': {
      const deleted = await new DeleteWatchUseCase(deps.catalog).execute(uuid(args.id));
      if (!deleted) throw new HttpError(404, 'Watch not found');
      return { success: true };
    }
    case 'list_competitive_prices':
      return deps.integrations.prices.list();
    case 'add_competitive_price':
      await deps.integrations.prices.addManual(args);
      return { success: true };
    case 'get_demand_report':
      return new DemandService(deps.db, deps.catalog).getReport(parseDays(args.days));
    case 'update_demand_request': {
      const { id, ...patch } = args;
      return new DemandService(deps.db, deps.catalog).updateRequest(id, patch);
    }
    case 'create_original_draft_from_demand':
      return new DemandService(deps.db, deps.catalog).createOriginalDraft(args);
    case 'get_marketing_report':
      return new MarketingService(deps.db, deps.catalog).getIntelligenceReport(parseDays(args.days));
    case 'list_competitor_signals':
      return new MarketingService(deps.db, deps.catalog).listSignals();
    case 'upsert_competitor_signals':
      return new MarketingService(deps.db, deps.catalog).upsertSignalsBulk(args);
    case 'delete_competitor_signal':
      await new MarketingService(deps.db, deps.catalog).deleteSignal(args.id);
      return { success: true };
    default:
      return undefined;
  }
}

export async function handleMcpJsonRpcMessage(
  msg: unknown,
  deps: CatalogMcpDeps,
): Promise<JsonRpcResponse | null> {
  if (!isPlainObject(msg)) return jsonRpcError(null, -32600, 'Invalid Request');
  const rawId = msg.id;
  if (rawId !== undefined && rawId !== null && !isValidRequestId(rawId)) return jsonRpcError(null, -32600, 'Invalid Request');
  if (typeof msg.method !== 'string' || !msg.method) return jsonRpcError(rawId ?? null, -32600, 'Invalid Request');
  if (rawId === undefined || rawId === null) return null;

  const id: string | number = rawId;
  const { method, params } = msg;

  if (method === 'initialize') {
    const requestedVersion = isPlainObject(params) ? params.protocolVersion : undefined;
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: negotiateProtocolVersion(requestedVersion),
        capabilities: { tools: {} },
        serverInfo: MCP_SERVER_INFO,
        instructions: MCP_INSTRUCTIONS,
      },
    };
  }
  if (method === 'ping') return { jsonrpc: '2.0', id, result: {} };
  if (method === 'tools/list') return { jsonrpc: '2.0', id, result: { tools: MCP_TOOLS } };
  if (method === 'tools/call') {
    if (!isPlainObject(params) || typeof params.name !== 'string' || !params.name) {
      return jsonRpcError(id, -32602, 'Tool name is required');
    }
    const rawArgs = params.arguments;
    if (rawArgs !== undefined && rawArgs !== null && !isPlainObject(rawArgs)) {
      return jsonRpcError(id, -32602, 'Tool arguments must be a JSON object');
    }
    const toolName = params.name;
    if (!MCP_TOOLS.some(tool => tool.name === toolName)) return jsonRpcError(id, -32602, `Unknown tool: ${toolName}`);
    try {
      const result = await executeTool(toolName, rawArgs ?? {}, deps);
      return { jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] } };
    } catch (err) {
      if (err instanceof HttpError) {
        return { jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: err.message }], isError: true } };
      }
      console.error('MCP tool failed:', err instanceof Error ? err.message : err);
      return { jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: 'Internal server error' }], isError: true } };
    }
  }
  return jsonRpcError(id, -32601, `Method not found: ${method}`);
}
