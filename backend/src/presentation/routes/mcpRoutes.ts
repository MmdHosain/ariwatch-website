import { Router } from 'express';
import { IntegrationService } from '../../application/integrations/IntegrationService';
import { handleMcpJsonRpcMessage, JsonRpcResponse } from '../../application/mcp/catalogMcp';
import { AuthService } from '../../application/services/AuthService';
import type { DbClient } from '../../domain/ports/Database';
import { WatchRepository } from '../../domain/repositories/WatchRepository';
import { asyncRoute, authMiddleware, rateLimit } from '../middleware';
import { requirePermission } from '../permissions';

const MAX_BATCH_SIZE = 20;

export function createMcpRoutes(
  auth: Pick<AuthService, 'authenticate'>,
  catalog: WatchRepository,
  integrations: IntegrationService,
  db: DbClient,
): Router {
  const router = Router();
  router.use(rateLimit(120, 60_000), authMiddleware(auth), requirePermission('catalog'));

  router.post('/', asyncRoute(async (req, res) => {
    const deps = { user: req.user!, catalog, integrations, db };
    const body = req.body;

    if (Array.isArray(body)) {
      if (body.length === 0 || body.length > MAX_BATCH_SIZE) {
        res.status(400).json({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid Request' } });
        return;
      }
      const responses: JsonRpcResponse[] = [];
      for (const item of body) {
        const result = await handleMcpJsonRpcMessage(item, deps);
        if (result !== null) responses.push(result);
      }
      if (responses.length === 0) {
        res.status(202).end();
        return;
      }
      res.json(responses);
      return;
    }

    if (!body || typeof body !== 'object') {
      res.status(400).json({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid Request' } });
      return;
    }

    const response = await handleMcpJsonRpcMessage(body, deps);
    if (response === null) {
      res.status(202).end();
      return;
    }
    res.json(response);
  }));

  router.get('/', (_req, res) => {
    res.setHeader('Allow', 'POST, DELETE, OPTIONS');
    res.status(405).json({ error: 'Method not allowed. Use POST for Streamable HTTP MCP requests.' });
  });

  router.delete('/', (_req, res) => {
    res.status(204).end();
  });

  return router;
}
