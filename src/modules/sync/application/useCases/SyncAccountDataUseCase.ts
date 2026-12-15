import { ISyncStatusRepository } from '../../domain/repositories/ISyncStatusRepository';
import { SyncType } from '../../domain/value-objects/SyncType';
import { IAtProtoRepoService } from '../../../atproto/application/IAtProtoRepoService';
import { ProcessMarginBookmarkFirehoseEventUseCase } from '../../../atproto/application/useCases/ProcessMarginBookmarkFirehoseEventUseCase';
import { ProcessMarginCollectionFirehoseEventUseCase } from '../../../atproto/application/useCases/ProcessMarginCollectionFirehoseEventUseCase';
import { ProcessMarginCollectionItemFirehoseEventUseCase } from '../../../atproto/application/useCases/ProcessMarginCollectionItemFirehoseEventUseCase';
import { IAtUriResolutionService } from '../../../cards/domain/services/IAtUriResolutionService';
import { ATPROTO_NSID } from '../../../../shared/constants/atproto';
import {
  BaseMarginSyncUseCase,
  BaseMarginSyncDTO,
  ValidationError,
} from './BaseMarginSyncUseCase';

export interface SyncAccountDataDTO extends BaseMarginSyncDTO {}

export { ValidationError };

// Backfills a curator's Margin records: bookmarks (URL cards), collections,
// then collection items (sequentially, to avoid same-collection races).
export class SyncAccountDataUseCase extends BaseMarginSyncUseCase {
  constructor(
    syncStatusRepo: ISyncStatusRepository,
    atProtoRepoService: IAtProtoRepoService,
    atUriResolutionService: IAtUriResolutionService,
    private processMarginBookmarkUseCase: ProcessMarginBookmarkFirehoseEventUseCase,
    private processMarginCollectionUseCase: ProcessMarginCollectionFirehoseEventUseCase,
    private processMarginCollectionItemUseCase: ProcessMarginCollectionItemFirehoseEventUseCase,
  ) {
    super(syncStatusRepo, atProtoRepoService, atUriResolutionService);
  }

  protected get syncType(): SyncType {
    return SyncType.account();
  }

  protected async performSync(curatorId: string): Promise<number> {
    console.log(
      `[SYNC:${this.syncType.value}] Starting account sync for curator: ${curatorId}`,
    );

    let totalProcessed = 0;

    // 1. Sync bookmarks first (creates URL cards)
    console.log(
      `[SYNC:${this.syncType.value}] Syncing bookmarks for ${curatorId}...`,
    );
    const bookmarksProcessed = await this.syncCollection(
      curatorId,
      ATPROTO_NSID.MARGIN.BOOKMARK,
      this.processMarginBookmarkUseCase,
    );
    totalProcessed += bookmarksProcessed;
    console.log(
      `[SYNC:${this.syncType.value}] Processed ${bookmarksProcessed} bookmarks`,
    );

    // 2. Sync collections (creates collection entities)
    console.log(
      `[SYNC:${this.syncType.value}] Syncing collections for ${curatorId}...`,
    );
    const collectionsProcessed = await this.syncCollection(
      curatorId,
      ATPROTO_NSID.MARGIN.COLLECTION,
      this.processMarginCollectionUseCase,
    );
    totalProcessed += collectionsProcessed;
    console.log(
      `[SYNC:${this.syncType.value}] Processed ${collectionsProcessed} collections`,
    );

    // 3. Sync collection items (links cards to collections)
    // NOTE: Process sequentially to prevent race conditions when multiple items
    // are added to the same collection concurrently
    console.log(
      `[SYNC:${this.syncType.value}] Syncing collection items for ${curatorId}...`,
    );
    const itemsProcessed = await this.syncCollection(
      curatorId,
      ATPROTO_NSID.MARGIN.COLLECTION_ITEM,
      this.processMarginCollectionItemUseCase,
      true, // sequential = true
    );
    totalProcessed += itemsProcessed;
    console.log(
      `[SYNC:${this.syncType.value}] Processed ${itemsProcessed} collection items`,
    );

    return totalProcessed;
  }
}
