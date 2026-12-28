import { Router } from 'express';
import { AuthService } from '../../application/services/AuthService';
import { AnalyticsService } from '../../application/analytics/AnalyticsService';
import { HttpError } from '../../application/errors';
import { mergeStorefrontConfig } from '../../domain/entities/StoreSettings';
import type { DbClient } from '../../domain/ports/Database';
import { asyncRoute, authMiddleware, rateLimit, requirePermission } from '../middleware';

function parseOptionalDate(value: unknown, label: string): Date | undefined {
  if (value === undefined || value === '') return undefined;
  const parsed = new Date(String(value));
  if (Number.isNaN(parsed.getTime())) throw new HttpError(400, `Invalid ${label} date`);
  return parsed;
}

export function createAnalyticsRoutes(auth: Pick<AuthService, 'authenticate'>, db: DbClient) {
  const router = Router();
  const service = new AnalyticsService(db);

  router.post(
    '/analytics/collect',
    rateLimit(120, 60_000),
    asyncRoute(async (req, res) => {
      const settingsRow = await db.storeSettings.findUnique({
        where: { id: true },
        select: { storefrontConfig: true },
      });
      const cfg = mergeStorefrontConfig(settingsRow?.storefrontConfig);
      if (!cfg.analytics.internalEnabled) {
        res.status(202).json({ ok: true, recorded: false });
        return;
      }

      let userId: string | null = null;
      const authorization = req.header('Authorization') || '';
      if (authorization.startsWith('Bearer ')) {
        try {
          const user = await auth.authenticate(authorization.slice(7));
          userId = user.id;
        } catch {
          userId = null;
        }
      }

      const result = await service.collect(req.body, {
        ip: req.ip || '',
        userAgent: req.header('user-agent') || '',
        country: req.header('cf-ipcountry') || req.header('x-country-code') || '',
        userId,
      });
      res.status(202).json({ ok: true, recorded: result.recorded });
    })
  );

  router.get(
    '/admin/analytics',
    authMiddleware(auth),
    requirePermission('orders'),
    asyncRoute(async (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      const daysRaw = req.query.days;
      const days = daysRaw === undefined || daysRaw === '' ? undefined : Number(daysRaw);
      if (days !== undefined && (!Number.isFinite(days) || days < 1 || days > 90)) {
        throw new HttpError(400, 'days must be a number between 1 and 90');
      }
      const from = parseOptionalDate(req.query.from, 'from');
      const to = parseOptionalDate(req.query.to, 'to');
      res.json(await service.getSummary({ days, from, to }));
    })
  );

  return router;
}
