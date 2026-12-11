import { WatchQueryOptions, WatchRepository } from '../../domain/repositories/WatchRepository';

export class GetWatchByIdUseCase {
  constructor(private watchRepository: WatchRepository) {}

  async execute(id: string, options?: WatchQueryOptions) {
    return await this.watchRepository.findById(id, options);
  }
}
