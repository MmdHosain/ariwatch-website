import { WatchQueryOptions, WatchRepository } from '../../domain/repositories/WatchRepository';

export class GetWatchesUseCase {
  constructor(private watchRepository: WatchRepository) {}

  async execute(options?: WatchQueryOptions) {
    return await this.watchRepository.findAll(options);
  }
}