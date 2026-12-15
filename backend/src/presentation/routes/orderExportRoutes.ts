import { Router } from 'express';
import { AuthService } from '../../application/services/AuthService';
import { Database } from '../../infrastructure/database/postgres';
import { HttpError } from '../../application/errors';
import { exportOrdersXlsx } from '../../application/imports/workbooks';
import { asyncRoute, authMiddleware, rateLimit } from '../middleware';
import { requirePermission } from '../permissions';

export function exportDateRange(query: Record<string, unknown>): [string | null, string | null] {
  const dates = [query.from, query.to].map(value => {
    if (value === undefined) return null;
    if (typeof value !== 'string' || !/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(value)) throw new HttpError(400, 'Use valid YYYY-MM-DD export dates');
    const date = new Date(`${value}T00:00:00Z`);
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) throw new HttpError(400, 'Use valid YYYY-MM-DD export dates');
    return value;
  });
  const [from, to] = dates;
  if (from && to && from > to) throw new HttpError(400, 'Export start date must precede the end date');
  return [from, to];
}

export function createOrderExportRoutes(auth: Pick<AuthService, 'authenticate'>, db: Database): Router {
  const router = Router();
  router.get('/orders/export', authMiddleware(auth), requirePermission('orders'), rateLimit(5, 60000), asyncRoute(async (req, res) => {
    const [from, to] = exportDateRange(req.query);
    const createdAt: { gte?: Date; lt?: Date } = {};
    if (from) createdAt.gte = new Date(`${from}T00:00:00.000Z`);
    if (to) createdAt.lt = new Date(new Date(`${to}T00:00:00.000Z`).getTime() + 86_400_000);
    const rows = await db.order.findMany({
      where: from || to ? { createdAt } : undefined,
      include: { user: { select: { mobile: true } } },
      orderBy: { createdAt: 'desc' },
      take: 10001,
    });
    if (rows.length > 10000) throw new HttpError(400, 'Choose a shorter date range (at most 10,000 orders per export)');
    const mapped = rows.map(row => ({ ...row, mobile: row.user.mobile }));
    res.type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet').attachment('ariwatch-orders.xlsx').send(await exportOrdersXlsx(mapped));
  }));
  return router;
}
