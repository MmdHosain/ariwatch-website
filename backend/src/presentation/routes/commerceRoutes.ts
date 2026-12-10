import { Router } from 'express';
import { AuthService } from '../../application/services/AuthService';
import { OrderService } from '../../application/services/OrderService';
import { Database, database } from '../../infrastructure/database/postgres';
import { email, language, object, text } from '../../application/validation';
import { asyncRoute, authMiddleware, rateLimit } from '../middleware';
import { requirePermission } from '../permissions';

export function createOrderRoutes(auth: AuthService, orders: OrderService) {
  const router = Router();
  router.use(authMiddleware(auth));
  router.get('/', asyncRoute(async (req, res) => { res.json(await orders.list(req.user!.id)); }));
  router.get('/:id', asyncRoute(async (req, res) => { res.json(await orders.detail(req.user!.id, req.params.id)); }));
  router.post('/', rateLimit(30, 10 * 60_000), asyncRoute(async (req, res) => {
    const result = await orders.create(req.user!.id, req.user!.mobile, req.header('Idempotency-Key'), req.body);
    res.status(result.replayed ? 200 : 201).json({ order: result.order, paymentUrl: result.paymentUrl });
  }));
  router.post('/:id/payment', rateLimit(20, 10 * 60_000), asyncRoute(async (req, res) => { res.json(await orders.resume(req.user!.id, req.user!.mobile, req.params.id)); }));
  return router;
}
export function createPaymentRoutes(orders: OrderService) {
  const router = Router();
  router.get('/zarinpal/callback', rateLimit(30, 60_000), asyncRoute(async (req, res) => {
    const result = await orders.callback(req.query.Authority, req.query.Status === 'OK');
    const origin = (process.env.FRONTEND_ORIGIN || 'http://localhost:3000').split(',')[0].trim().replace(/\/$/, '');
    res.redirect(303, `${origin}/${result.lang}/checkout/result?orderId=${result.id}&payment=${result.paid ? 'success' : 'failed'}`);
  }));
  return router;
}
export function createFormRoutes(db: Database = database) {
  const router = Router();
  router.post('/concierge', rateLimit(5, 60_000), asyncRoute(async (req, res) => {
    const body = object(req.body);
    const created = await db.conciergeRequest.create({
      data: {
        name: text(body.name, 'Name', 150, 2),
        email: email(body.email),
        model: body.model === undefined ? '' : text(body.model, 'Model', 255, 0),
        message: text(body.message, 'Message', 5000, 10),
        lang: language(body.lang),
      },
      select: { id: true },
    });
    res.status(201).json({ success: true, id: created.id });
  }));
  router.post('/newsletter', rateLimit(10, 60_000), asyncRoute(async (req, res) => {
    const body = object(req.body);
    await db.newsletterSubscription.createMany({
      data: [{ email: email(body.email), lang: language(body.lang) }],
      skipDuplicates: true,
    });
    res.json({ success: true });
  }));
  return router;
}
export function createAdminRoutes(auth: AuthService, orders: OrderService, db: Database = database) {
  const router = Router();
  const guard = [authMiddleware(auth), requirePermission('orders')];
  router.get('/orders', ...guard, asyncRoute(async (_req, res) => { res.json(await orders.list()); }));
  router.patch('/orders/:id', ...guard, asyncRoute(async (req, res) => { res.json(await orders.setStatus(req.params.id, object(req.body).status)); }));
  router.get('/concierge', ...guard, asyncRoute(async (_req, res) => {
    const rows = await db.conciergeRequest.findMany({
      orderBy: { createdAt: 'desc' },
      take: 500,
      select: { id: true, name: true, email: true, model: true, message: true, lang: true, createdAt: true },
    });
    res.json(rows);
  }));
  router.get('/newsletter', ...guard, asyncRoute(async (_req, res) => {
    const rows = await db.newsletterSubscription.findMany({
      orderBy: { createdAt: 'desc' },
      take: 500,
      select: { id: true, email: true, lang: true, createdAt: true },
    });
    res.json(rows);
  }));
  return router;
}
