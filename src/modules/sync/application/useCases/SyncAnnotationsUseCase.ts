import { ISyncStatusRepository } from '../../domain/repositories/ISyncStatusRepository';
import { SyncType } from '../../domain/value-objects/SyncType';
import { IAtProtoRepoService } from '../../../atproto/application/IAtProtoRepoService';
import { ProcessMarginNoteFirehoseEventUseCase } from '../../../atproto/application/useCases/ProcessMarginNoteFirehoseEventUseCase';
import { ProcessMarginCollectionItemFirehoseEventUseCase } from '../../../atproto/application/useCases/ProcessMarginCollectionItemFirehoseEventUseCase';
import { IAtUriResolutionService } from '../../../cards/domain/services/IAtUriResolutionService';
import { ATPROTO_NSID } from '../../../../shared/constants/atproto';
import { EnvironmentConfigService } from 'src/shared/infrastructure/config/EnvironmentConfigService';
import {
  BaseMarginSyncUseCase,
  BaseMarginSyncDTO,
} from './BaseMarginSyncUseCase';

export interface SyncAnnotationsDTO extends BaseMarginSyncDTO {}

// Backfills a curator's margin notes as annotation cards, then re-runs the
// collection item sync so items referencing those notes (skipped during the
// account sync, when the notes weren't mirrored yet) get linked. Notes must
// be synced before the item re-run — that ordering is the whole point of
// this scope.
export class SyncAnnotationsUseCase extends BaseMarginSyncUseCase {
  constructor(
    syncStatusRepo: ISyncStatusRepository,
    atProtoRepoService: IAtProtoRepoService,
    atUriResolutionService: IAtUriResolutionService,
    private processMarginNoteUseCase: ProcessMarginNoteFirehoseEventUseCase,
    private processMarginCollectionItemUseCase: ProcessMarginCollectionItemFirehoseEventUseCase,
  ) {
    super(syncStatusRepo, atProtoRepoService, atUriResolutionService);
  }

  protected get syncType(): SyncType {
    return SyncType.annotations();
  }

  protected async performSync(curatorId: string): Promise<number> {
    console.log(
      `[SYNC:${this.syncType.value}] Starting annotation sync for curator: ${curatorId}`,
    );

    let totalProcessed = 0;

    // 1. Sync margin notes (creates annotation cards; 'bookmarking'
    // motivations become URL cards inside the note use case)
    // Outside prod our own app's annotations publish to the env-suffixed
    // cosmik collection while third-party-client notes stay in at.margin.note
    // — list both. Per-record dedup across the two is free (resolveAtUri).
    const collections = new EnvironmentConfigService().getAtProtoCollections();
    const noteCollections =
      collections.annotation === collections.marginNote
        ? [collections.marginNote]
        : [collections.marginNote, collections.annotation];

    for (const noteCollection of noteCollections) {
      console.log(
        `[SYNC:${this.syncType.value}] Syncing notes (${noteCollection}) for ${curatorId}...`,
      );
      const notesProcessed = await this.syncCollection(
        curatorId,
        noteCollection,
        this.processMarginNoteUseCase,
      );
      totalProcessed += notesProcessed;
      console.log(
        `[SYNC:${this.syncType.value}] Processed ${notesProcessed} notes from ${noteCollection}`,
      );
    }

    // 2. Re-run collection items (sequentially, same as the account sync) —
    // links the freshly mirrored notes into their collections. Idempotent:
    // already-processed items skip via AT URI resolution.
    console.log(
      `[SYNC:${this.syncType.value}] Re-syncing collection items for ${curatorId}...`,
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
