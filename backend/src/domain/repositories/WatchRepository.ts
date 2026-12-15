import { Watch } from '../entities/Watch';

export interface WatchQueryOptions {
  includeDrafts?: boolean;
}

export interface WatchRepository {
  findAll(options?: WatchQueryOptions): Promise<Watch[]>;
  findById(id: string, options?: WatchQueryOptions): Promise<Watch | null>;
  create(watch: Omit<Watch, 'id'>): Promise<Watch>;
  update(id: string, watch: Partial<Omit<Watch, 'id'>>): Promise<Watch | null>;
  delete(id: string): Promise<boolean>;
}
