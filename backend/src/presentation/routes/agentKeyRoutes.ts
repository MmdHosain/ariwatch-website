import { Router } from 'express';
import { AuthService } from '../../application/services/AuthService';
import { AgentKeyService } from '../../application/services/AgentKeyService';
import { Database, database } from '../../infrastructure/database/postgres';
import { asyncRoute, authMiddleware, rateLimit, requireAdmin } from '../middleware';

export function createAgentKeyRoutes(auth: Pick<AuthService, 'authenticate'>, db: Database = database): Router {
  const router = Router();
  const service = new AgentKeyService(db);
  router.use(authMiddleware(auth), requireAdmin);
  router.get('/', asyncRoute(async (_req, res) => {
    res.json(await service.list());
  }));
  router.post('/', rateLimit(10, 60_000), asyncRoute(async (req, res) => {
    res.status(201).json(await service.create(req.user!.id, req.body));
  }));
  router.delete('/:id', rateLimit(20, 60_000), asyncRoute(async (req, res) => {
    res.json(await service.revoke(req.params.id));
  }));
  return router;
}
