import { Router } from 'express';
import { AuthService } from '../../application/services/AuthService';
import { DemandService } from '../../application/demand/DemandService';
import { HttpError } from '../../application/errors';
import type { DbClient } from '../../domain/ports/Database';
import type { WatchRepository } from '../../domain/repositories/WatchRepository';
import { asyncRoute, authMiddleware, rateLimit, requirePermission } from '../middleware';

export function createDemandRoutes(
  auth: Pick<AuthService, 'authenticate'>,
  db: DbClient,
  catalog: WatchRepository
) {
  const router = Router();
  const service = new DemandService(db, catalog);

  router.post(
    '/demand/search',
    rateLimit(60, 60_000),
    asyncRoute(async (req, res) => {
      const result = await service.recordSearch(req.body, {
        ip: req.ip || '',
        userAgent: req.header('user-agent') || '',
      });
      res.status(202).json({ ok: true, recorded: result.recorded });
    })
  );

  router.post(
    '/demand/requests',
    rateLimit(10, 60_000),
    asyncRoute(async (req, res) => {
      const created = await service.createRequest(req.body, {
        ip: req.ip || '',
        userAgent: req.header('user-agent') || '',
      });
      res.status(201).json({ success: true, ...created });
    })
  );

  router.get(
    '/admin/demand/report',
    authMiddleware(auth),
    requirePermission('catalog'),
    asyncRoute(async (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      const daysRaw = req.query.days;
      const days = daysRaw === undefined || daysRaw === '' ? 30 : Number(daysRaw);
      if (!Number.isFinite(days) || days < 1 || days > 365) {
        throw new HttpError(400, 'days must be a number between 1 and 365');
      }
      res.json(await service.getReport(days));
    })
  );

  router.patch(
    '/admin/demand/requests/:id',
    authMiddleware(auth),
    requirePermission('catalog'),
    asyncRoute(async (req, res) => {
      res.json(await service.updateRequest(req.params.id, req.body));
    })
  );

  router.post(
    '/admin/demand/create-draft',
    authMiddleware(auth),
    requirePermission('catalog'),
    asyncRoute(async (req, res) => {
      const result = await service.createOriginalDraft(req.body);
      res.status(201).json(result);
    })
  );

  return router;
}
