import { Router } from 'express';
import { AuthService } from '../../application/services/AuthService';
import { OrderService } from '../../application/services/OrderService';
import { withTransaction } from '../../domain/ports/Database';
import { Database } from '../../infrastructure/database/postgres';
import { HttpError } from '../../application/errors';
import { object, uuid, text } from '../../application/validation';
import { discountInput, mapDiscount } from '../../application/commerce/discounts';
import { asyncRoute, authMiddleware, rateLimit } from '../middleware';
import { requirePermission, roles } from '../permissions';
import { salesReport } from '../../application/commerce/sales';
import { configuredAdminMobiles } from '../../application/auth/adminMobiles';
import { createStoreSettingsRoutes } from './storeSettingsRoutes';

function isUniqueError(error: any): boolean {
  return error?.code === 'P2002' || error?.code === '23505' || error?.cause?.code === '23505';
}

export function createCommerceFeatureRoutes(auth: AuthService, orders: OrderService, db: Database, storefrontMediaDirectory?: string) {
  const router = Router();
  const authenticated = authMiddleware(auth);
  router.use(createStoreSettingsRoutes(auth, db, storefrontMediaDirectory));
  router.post('/checkout/quote', rateLimit(60, 60_000), asyncRoute(async (req, res) => { res.json(await orders.quote(req.body)); }));
  router.get('/admin/discounts', authenticated, requirePermission('settings'), asyncRoute(async (_req, res) => {
    const rows = await db.discountCode.findMany({ orderBy: { createdAt: 'desc' }, take: 500 });
    res.json(rows.map(mapDiscount));
  }));
  router.post('/admin/discounts', authenticated, requirePermission('settings'), asyncRoute(async (req, res) => {
    const input = discountInput(req.body);
    try {
      const created = await db.discountCode.create({ data: input });
      res.status(201).json(mapDiscount(created));
    } catch (error: any) {
      if (isUniqueError(error)) throw new HttpError(409, 'This coupon code already exists');
      throw error;
    }
  }));
  router.put('/admin/discounts/:id', authenticated, requirePermission('settings'), asyncRoute(async (req, res) => {
    const input = discountInput(req.body);
    const id = uuid(req.params.id);
    const row = await withTransaction(db, async tx => {
      const current = (await tx.$queryRaw<any[]>`SELECT * FROM discount_codes WHERE id=${id}::uuid FOR UPDATE`)[0];
      if (!current) throw new HttpError(404, 'Coupon not found');
      if (current.code !== input.code) throw new HttpError(400, 'Coupon codes are immutable; create another coupon to use a different code');
      if (input.usageLimit !== null && input.usageLimit < current.used_count) throw new HttpError(400, 'Usage limit cannot be below current usage');
      const { code: _code, ...updates } = input;
      return tx.discountCode.update({ where: { id: current.id }, data: updates });
    });
    res.json(mapDiscount(row));
  }));
  router.delete('/admin/discounts/:id', authenticated, requirePermission('settings'), asyncRoute(async (req, res) => {
    const id = uuid(req.params.id);
    const updated = await db.discountCode.updateMany({ where: { id }, data: { enabled: false } });
    if (!updated.count) throw new HttpError(404, 'Coupon not found');
    const row = await db.discountCode.findUnique({ where: { id } });
    res.json(mapDiscount(row));
  }));
  router.get('/admin/users', authenticated, requirePermission('roles'), asyncRoute(async (_req, res) => {
    const rows = await db.user.findMany({
      orderBy: { createdAt: 'desc' },
      take: 500,
      select: { id: true, mobile: true, role: true, createdAt: true },
    });
    res.json(rows);
  }));
  router.patch('/admin/users/:id/role', authenticated, requirePermission('roles'), asyncRoute(async (req, res) => {
    const role = text(object(req.body).role, 'Role', 30);
    if (!roles.includes(role as typeof roles[number])) throw new HttpError(400, 'Invalid staff role');
    const id = uuid(req.params.id);
    if (id === req.user!.id && role !== 'admin') throw new HttpError(409, 'You cannot remove your own administrator access');
    const row = await db.user.findUnique({ where: { id }, select: { mobile: true } });
    if (!row) throw new HttpError(404, 'User not found');
    if (configuredAdminMobiles().includes(row.mobile) && role !== 'admin') throw new HttpError(409, 'Configured owner accounts retain administrator access');
    const updated = await db.user.update({ where: { id }, data: { role }, select: { id: true, mobile: true, role: true } });
    res.json(updated);
  }));
  router.get('/admin/sales', authenticated, requirePermission('orders'), asyncRoute(async (req, res) => {
    res.json(await salesReport(db, req.query.from, req.query.to));
  }));
  router.post('/admin/orders/:id/refund-completed', authenticated, requirePermission('orders'), asyncRoute(async (req, res) => { res.json(await orders.markRefunded(req.params.id, object(req.body).reference)); }));
  return router;
}
