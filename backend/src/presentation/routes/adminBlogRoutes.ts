import { Router } from 'express';
import type { Prisma } from '@prisma/client';
import { AuthService } from '../../application/services/AuthService';
import { Database } from '../../infrastructure/database/postgres';
import { HttpError } from '../../application/errors';
import { object, uuid } from '../../application/validation';
import { articleInput, mapArticle, mapComment } from '../../application/blog/blogValidation';
import { asyncRoute, authMiddleware } from '../middleware';
import { requirePermission } from '../permissions';

function isUniqueError(error: any): boolean {
  return error?.code === 'P2002' || error?.code === '23505' || error?.cause?.code === '23505';
}

export function createAdminBlogRoutes(auth: Pick<AuthService, 'authenticate'>, db: Database): Router {
  const router = Router();
  router.use(authMiddleware(auth), requirePermission('blog'));
  router.get('/', asyncRoute(async (_req, res) => {
    const rows = await db.blogArticle.findMany({ orderBy: { updatedAt: 'desc' }, take: 500 });
    res.json(rows.map(mapArticle));
  }));
  router.get('/comments', asyncRoute(async (_req, res) => {
    const rows = await db.blogComment.findMany({
      include: { article: { select: { title: true } } },
      orderBy: { createdAt: 'desc' },
      take: 500,
    });
    rows.sort((a, b) => (a.status === 'pending' ? 0 : 1) - (b.status === 'pending' ? 0 : 1));
    res.json(rows.map(mapComment));
  }));
  router.patch('/comments/:id', asyncRoute(async (req, res) => {
    const status = object(req.body).status;
    if (!['approved', 'rejected', 'pending'].includes(status as string)) throw new HttpError(400, 'Invalid comment status');
    const id = uuid(req.params.id);
    const updated = await db.blogComment.updateMany({ where: { id }, data: { status: status as string } });
    if (!updated.count) throw new HttpError(404, 'Comment not found');
    const row = await db.blogComment.findUnique({ where: { id } });
    res.json(mapComment(row));
  }));
  async function save(raw: unknown, authorId: string, id?: string) {
    const input = articleInput(raw);
    const ids = input.blocks.flatMap(block => block.type === 'product' ? [block.watchId] : []);
    if (ids.length) {
      const found = await db.watch.findMany({ where: { id: { in: ids } }, select: { id: true } });
      if (new Set(found.map(row => row.id)).size !== new Set(ids).size) throw new HttpError(400, 'An embedded product no longer exists');
    }
    try {
      const now = new Date();
      if (id) {
        const existing = await db.blogArticle.findUnique({ where: { id }, select: { publishedAt: true } });
        if (!existing) throw new HttpError(404, 'Article not found');
        const updated = await db.blogArticle.update({
          where: { id },
          data: {
            lang: input.lang, title: input.title, slug: input.slug, excerpt: input.excerpt,
            blocks: input.blocks as unknown as Prisma.InputJsonValue, status: input.status,
            publishedAt: input.status === 'published' ? (existing.publishedAt ?? now) : existing.publishedAt,
            updatedAt: now,
          },
        });
        return mapArticle(updated);
      }
      const created = await db.blogArticle.create({
        data: {
          lang: input.lang, title: input.title, slug: input.slug, excerpt: input.excerpt,
          blocks: input.blocks as unknown as Prisma.InputJsonValue, status: input.status,
          authorId, publishedAt: input.status === 'published' ? now : null,
        },
      });
      return mapArticle(created);
    } catch (error: any) {
      if (isUniqueError(error)) throw new HttpError(409, 'This language already has an article with this slug');
      throw error;
    }
  }
  router.post('/', asyncRoute(async (req, res) => { res.status(201).json(await save(req.body, req.user!.id)); }));
  router.put('/:id', asyncRoute(async (req, res) => { res.json(await save(req.body, req.user!.id, uuid(req.params.id))); }));
  router.delete('/:id', asyncRoute(async (req, res) => {
    const deleted = await db.blogArticle.deleteMany({ where: { id: uuid(req.params.id) } });
    if (!deleted.count) throw new HttpError(404, 'Article not found');
    res.status(204).end();
  }));
  return router;
}
