import type { DbClient } from './Database';
import type { WatchRepository } from '../repositories/WatchRepository';

export type CatalogRepositoryFactory = (client: DbClient) => WatchRepository;
