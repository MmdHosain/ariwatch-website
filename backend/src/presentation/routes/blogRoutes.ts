import { Router } from 'express';
import { AuthService } from '../../application/services/AuthService';
import { Database } from '../../infrastructure/database/postgres';
import { HttpError } from '../../application/errors';
import { language, object, text, uuid } from '../../application/validation';
import { articleSummary, mapArticle, mapComment } from '../../application/blog/blogValidation';
import { asyncRoute, authMiddleware, rateLimit } from '../middleware';

export function createBlogRoutes(auth: Pick<AuthService, 'authenticate'>, db: Database): Router {
  const router = Router();
  router.get('/', asyncRoute(async (req, res) => {
    const lang = language(req.query.lang);
    const rows = await db.blogArticle.findMany({
      where: { lang, status: 'published' },
      orderBy: [{ publishedAt: 'desc' }, { id: 'asc' }],
      take: 500,
    });
    res.json(rows.map(articleSummary));
  }));
  router.post('/:id/comments', authMiddleware(auth), rateLimit(5, 60000), asyncRoute(async (req, res) => {
    const id = uuid(req.params.id, 'Article ID');
    const input = object(req.body);
    const article = await db.blogArticle.findFirst({ where: { id, status: 'published' }, select: { id: true } });
    if (!article) throw new HttpError(404, 'Article not found');
    const created = await db.blogComment.create({
      data: { articleId: id, userId: req.user!.id, name: text(input.name, 'Name', 100, 2), body: text(input.body, 'Comment', 2000, 2) },
    });
    res.status(201).json(mapComment(created));
  }));
  router.get('/:slug/comments', asyncRoute(async (req, res) => {
    const rows = await db.blogComment.findMany({
      where: {
        status: 'approved',
        article: { slug: text(req.params.slug, 'Slug', 180), lang: language(req.query.lang), status: 'published' },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    res.json(rows.map(mapComment));
  }));
  router.get('/:slug', asyncRoute(async (req, res) => {
    const article = await db.blogArticle.findFirst({
      where: { slug: text(req.params.slug, 'Slug', 180), lang: language(req.query.lang), status: 'published' },
    });
    if (!article) throw new HttpError(404, 'Article not found');
    res.json(mapArticle(article));
  }));
  return router;
}
