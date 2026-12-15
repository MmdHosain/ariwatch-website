import { Router } from 'express';
import { AuthService } from '../../application/services/AuthService';
import { withTransaction } from '../../domain/ports/Database';
import { Database, database } from '../../infrastructure/database/postgres';
import { asyncRoute, authMiddleware, rateLimit } from '../middleware';
import { object, uuid } from '../../application/validation';
import { HttpError } from '../../application/errors';

export function createWishlistRoutes(auth: AuthService, db: Database = database) {
  const router = Router();
  router.use(authMiddleware(auth));
  router.get('/', asyncRoute(async (req, res) => {
    const rows = await db.wishlistItem.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      select: { watchId: true },
    });
    res.json({ watchIds: rows.map(row => row.watchId) });
  }));
  router.put('/', rateLimit(60, 60_000), asyncRoute(async (req, res) => {
    const raw = object(req.body).watchIds;
    if (!Array.isArray(raw) || raw.length > 100) throw new HttpError(400, 'Wishlist can contain at most 100 watches');
    const requested = Array.from(new Set(raw.map(id => uuid(id, 'Watch ID'))));
    const watchIds = await withTransaction(db, async tx => {
      await tx.$queryRaw`SELECT id FROM users WHERE id=${req.user!.id}::uuid FOR UPDATE`;
      const watches = requested.length
        ? await tx.$queryRaw<{ id: string }[]>`SELECT id FROM watches WHERE id=ANY(${requested}::uuid[]) AND status='published' ORDER BY id FOR KEY SHARE`
        : [];
      const available = new Set(watches.map(row => row.id));
      const ids = requested.filter(id => available.has(id));
      await tx.wishlistItem.deleteMany({ where: { userId: req.user!.id } });
      if (ids.length) {
        await tx.wishlistItem.createMany({ data: ids.map(watchId => ({ userId: req.user!.id, watchId })) });
      }
      return ids;
    });
    res.json({ watchIds });
  }));
  return router;
}
