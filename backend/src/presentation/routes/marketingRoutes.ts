import { Router } from 'express';
import { AuthService } from '../../application/services/AuthService';
import { MarketingService } from '../../application/marketing/MarketingService';
import { HttpError } from '../../application/errors';
import type { DbClient } from '../../domain/ports/Database';
import type { WatchRepository } from '../../domain/repositories/WatchRepository';
import { asyncRoute, authMiddleware, requirePermission } from '../middleware';

export function createMarketingRoutes(
  auth: Pick<AuthService, 'authenticate'>,
  db: DbClient,
  catalog: WatchRepository
) {
  const router = Router();
  const service = new MarketingService(db, catalog);
  const guard = [authMiddleware(auth), requirePermission('catalog')];

  router.get(
    '/admin/marketing/report',
    ...guard,
    asyncRoute(async (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      const daysRaw = req.query.days;
      const days = daysRaw === undefined || daysRaw === '' ? 30 : Number(daysRaw);
      if (!Number.isFinite(days) || days < 1 || days > 365) {
        throw new HttpError(400, 'days must be a number between 1 and 365');
      }
      res.json(await service.getIntelligenceReport(days));
    })
  );

  router.get(
    '/admin/marketing/signals',
    ...guard,
    asyncRoute(async (_req, res) => {
      res.json(await service.listSignals());
    })
  );

  router.post(
    '/admin/marketing/signals',
    ...guard,
    asyncRoute(async (req, res) => {
      res.status(201).json(await service.upsertSignal(req.body));
    })
  );

  router.post(
    '/admin/marketing/signals/bulk',
    ...guard,
    asyncRoute(async (req, res) => {
      res.status(201).json(await service.upsertSignalsBulk(req.body));
    })
  );

  router.delete(
    '/admin/marketing/signals/:id',
    ...guard,
    asyncRoute(async (req, res) => {
      await service.deleteSignal(req.params.id);
      res.status(204).end();
    })
  );

  return router;
}
