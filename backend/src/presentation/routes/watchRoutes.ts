import { Router, Request } from 'express';
import { GetWatchesUseCase } from '../../application/use-cases/GetWatches';
import { GetWatchByIdUseCase } from '../../application/use-cases/GetWatchById';
import { CreateWatchUseCase } from '../../application/use-cases/CreateWatch';
import { UpdateWatchUseCase } from '../../application/use-cases/UpdateWatch';
import { DeleteWatchUseCase } from '../../application/use-cases/DeleteWatch';
import { PostgresWatchRepository } from '../../infrastructure/repositories/PostgresWatchRepository';
import { WatchRepository } from '../../domain/repositories/WatchRepository';
import { Watch } from '../../domain/entities/Watch';
import { AuthService } from '../../application/services/AuthService';
import { HttpError } from '../../application/errors';
import { uuid, watchData } from '../../application/validation';
import { asyncRoute, authMiddleware, requirePermission } from '../middleware';
import { hasPermission } from '../permissions';
import { searchCatalog } from '../../application/catalog/search';

async function authorizeDraftAccess(req: Request, auth: AuthService): Promise<{ includeDrafts: boolean; statusFilter?: 'draft' | 'published' }> {
  const wantsDrafts = req.query.includeDrafts === 'true' || req.query.includeDrafts === '1';
  const status = req.query.status;
  if (status !== undefined && status !== 'draft' && status !== 'published') throw new HttpError(400, 'Invalid status filter');
  if (!wantsDrafts && status === undefined) return { includeDrafts: false };
  const authorization = req.header('Authorization') ?? '';
  if (!authorization.startsWith('Bearer ')) throw new HttpError(401, 'Sign in to continue');
  const user = await auth.authenticate(authorization.slice(7));
  if (!hasPermission(user.role, 'catalog')) throw new HttpError(403, 'Your account does not have permission for this section');
  return { includeDrafts: true, ...(status ? { statusFilter: status } : {}) };
}

export function createWatchRoutes(auth: AuthService, repository: WatchRepository = new PostgresWatchRepository()) {
  const router = Router();
  router.get('/', asyncRoute(async (req, res) => {
    if (req.query.q !== undefined && (typeof req.query.q !== 'string' || req.query.q.length > 100)) throw new HttpError(400, 'Search must contain at most 100 characters');
    const { includeDrafts, statusFilter } = await authorizeDraftAccess(req, auth);
    const watches = await new GetWatchesUseCase(repository).execute({ includeDrafts });
    const filtered = statusFilter ? watches.filter(watch => watch.status === statusFilter) : watches;
    res.json(searchCatalog(filtered, (req.query.q as string) || ''));
  }));
  router.get('/:id', asyncRoute(async (req, res) => {
    const { includeDrafts } = await authorizeDraftAccess(req, auth);
    const watch = await new GetWatchByIdUseCase(repository).execute(uuid(req.params.id), { includeDrafts });
    if (!watch) throw new HttpError(404, 'Watch not found');
    res.json(watch);
  }));
  router.post('/', authMiddleware(auth), requirePermission('catalog'), asyncRoute(async (req, res) => {
    res.status(201).json(await new CreateWatchUseCase(repository).execute(watchData(req.body) as Omit<Watch, 'id'>));
  }));
  router.put('/:id', authMiddleware(auth), requirePermission('catalog'), asyncRoute(async (req, res) => {
    const watch = await new UpdateWatchUseCase(repository).execute(uuid(req.params.id), watchData(req.body, true) as Partial<Omit<Watch, 'id'>>);
    if (!watch) throw new HttpError(404, 'Watch not found');
    res.json(watch);
  }));
  router.delete('/:id', authMiddleware(auth), requirePermission('catalog'), asyncRoute(async (req, res) => {
    if (!await new DeleteWatchUseCase(repository).execute(uuid(req.params.id))) throw new HttpError(404, 'Watch not found');
    res.status(204).end();
  }));
  return router;
}
