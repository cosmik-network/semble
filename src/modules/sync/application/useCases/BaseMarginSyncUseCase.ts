import { Result, ok, err } from '../../../../shared/core/Result';
import { UseCase } from '../../../../shared/core/UseCase';
import { UseCaseError } from '../../../../shared/core/UseCaseError';
import { AppError } from '../../../../shared/core/AppError';
import { ISyncStatusRepository } from '../../domain/repositories/ISyncStatusRepository';
import { DID } from '../../../user/domain/value-objects/DID';
import { SyncStatus } from '../../domain/SyncStatus';
import { SyncType } from '../../domain/value-objects/SyncType';
import { IAtProtoRepoService } from '../../../atproto/application/IAtProtoRepoService';
import { ProcessMarginBookmarkFirehoseEventUseCase } from '../../../atproto/application/useCases/ProcessMarginBookmarkFirehoseEventUseCase';
import { ProcessMarginCollectionFirehoseEventUseCase } from '../../../atproto/application/useCases/ProcessMarginCollectionFirehoseEventUseCase';
import { ProcessMarginCollectionItemFirehoseEventUseCase } from '../../../atproto/application/useCases/ProcessMarginCollectionItemFirehoseEventUseCase';
import { ProcessMarginNoteFirehoseEventUseCase } from '../../../atproto/application/useCases/ProcessMarginNoteFirehoseEventUseCase';
import {
  Environment,
  EnvironmentConfigService,
} from 'src/shared/infrastructure/config/EnvironmentConfigService';
import { IAtUriResolutionService } from '../../../cards/domain/services/IAtUriResolutionService';

// Resync interval: 7 days in milliseconds
const RESYNC_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000;

// The firehose use cases a sync can replay records through. Concrete union
// (not a structural interface) so each replay DTO stays type-checked against
// its use case's expected record shape.
export type MarginFirehoseUseCase =
  | ProcessMarginBookmarkFirehoseEventUseCase
  | ProcessMarginCollectionFirehoseEventUseCase
  | ProcessMarginCollectionItemFirehoseEventUseCase
  | ProcessMarginNoteFirehoseEventUseCase;

export class ValidationError extends UseCaseError {
  constructor(message: string) {
    super(message);
  }
}

export interface BaseMarginSyncDTO {
  curatorId: string;
  cardId: string;
}

// Shared backfill machinery: gating (per-scope sync status row with row lock,
// PROD-never/dev-7-day resync, LOCAL test-account restriction), PDS record
// pagination with batched replay, and per-record dedup. Subclasses declare
// their scope and which collections to replay.
export abstract class BaseMarginSyncUseCase implements UseCase<
  BaseMarginSyncDTO,
  Result<void, ValidationError | AppError.UnexpectedError>
> {
  constructor(
    protected syncStatusRepo: ISyncStatusRepository,
    protected atProtoRepoService: IAtProtoRepoService,
    protected atUriResolutionService: IAtUriResolutionService,
  ) {}

  protected abstract get syncType(): SyncType;

  protected abstract performSync(curatorId: string): Promise<number>;

  async execute(
    request: BaseMarginSyncDTO,
  ): Promise<Result<void, ValidationError | AppError.UnexpectedError>> {
    let syncStatus: SyncStatus | undefined;

    try {
      const envConfig = new EnvironmentConfigService();

      console.log(
        `[SYNC:${this.syncType.value}] ${this.constructor.name} triggered for curator: ${request.curatorId}, card: ${request.cardId}`,
      );

      // Create DID value object
      const didResult = DID.create(request.curatorId);
      if (didResult.isErr()) {
        return err(new ValidationError(didResult.error.message));
      }
      const curatorId = didResult.value;

      // Check if user has already been synced or is currently syncing
      // Use SELECT FOR UPDATE to prevent concurrent sync attempts
      const syncStatusResult =
        await this.syncStatusRepo.findAndLockByCuratorIdAndSyncType(
          curatorId,
          this.syncType,
        );
      if (syncStatusResult.isErr()) {
        console.error(
          `[SYNC:${this.syncType.value}] Error fetching sync status:`,
          syncStatusResult.error,
        );
        return err(AppError.UnexpectedError.create(syncStatusResult.error));
      }

      const existingSyncStatus = syncStatusResult.value;

      // Defense in depth: check if another process is already syncing
      if (existingSyncStatus && existingSyncStatus.syncState.isInProgress()) {
        console.log(
          `[SYNC:${this.syncType.value}] User ${request.curatorId} sync is already in progress, skipping`,
        );
        return ok(undefined);
      }

      // Check if already synced - environment-aware behavior
      if (existingSyncStatus && existingSyncStatus.syncState.isCompleted()) {
        const environment = envConfig.get().environment;

        // In production, never auto-resync
        if (environment === Environment.PROD) {
          console.log(
            `[SYNC:${this.syncType.value}] User ${request.curatorId} has already been synced, skipping (PROD)`,
          );
          return ok(undefined);
        }

        // In dev/local, check if resync is needed based on time
        const lastSyncedAt = existingSyncStatus.lastSyncedAt;
        if (lastSyncedAt) {
          const timeSinceLastSync = Date.now() - lastSyncedAt.getTime();
          const daysSinceLastSync = Math.floor(
            timeSinceLastSync / (24 * 60 * 60 * 1000),
          );

          if (timeSinceLastSync < RESYNC_INTERVAL_MS) {
            console.log(
              `[SYNC:${this.syncType.value}] User ${request.curatorId} was synced ${daysSinceLastSync} days ago, skipping (${environment})`,
            );
            return ok(undefined);
          }

          console.log(
            `[SYNC:${this.syncType.value}] User ${request.curatorId} was synced ${daysSinceLastSync} days ago, triggering resync (${environment})`,
          );
        } else {
          console.log(
            `[SYNC:${this.syncType.value}] User ${request.curatorId} has no lastSyncedAt timestamp, triggering resync (${environment})`,
          );
        }
      }

      // only listen for test account in local env
      if (
        envConfig.get().environment === Environment.LOCAL &&
        curatorId.toString() !== process.env.BSKY_DID
      ) {
        return ok(undefined);
      }

      if (existingSyncStatus) {
        // Create or update sync status to mark in progress
        syncStatus = existingSyncStatus;
        syncStatus.markSyncInProgress();
      } else {
        const newSyncStatusResult = SyncStatus.createNew(
          curatorId,
          this.syncType,
        );
        if (newSyncStatusResult.isErr()) {
          return err(
            AppError.UnexpectedError.create(newSyncStatusResult.error),
          );
        }
        syncStatus = newSyncStatusResult.value;
        syncStatus.markSyncInProgress();
      }

      // Save sync status
      const saveResult = await this.syncStatusRepo.save(syncStatus);
      if (saveResult.isErr()) {
        console.error(
          `[SYNC:${this.syncType.value}] Error saving sync status:`,
          saveResult.error,
        );
        return err(AppError.UnexpectedError.create(saveResult.error));
      }

      console.log(
        `[SYNC:${this.syncType.value}] Starting sync process for user ${request.curatorId}...`,
      );

      // Perform the sync
      const recordsProcessed = await this.performSync(request.curatorId);

      // Mark sync as completed
      syncStatus.markSyncCompleted(recordsProcessed);
      await this.syncStatusRepo.save(syncStatus);

      console.log(
        `[SYNC:${this.syncType.value}] Successfully completed sync for ${request.curatorId}: ${recordsProcessed} records processed`,
      );

      return ok(undefined);
    } catch (error) {
      // Mark sync as failed if we have a syncStatus object
      if (syncStatus) {
        syncStatus.markSyncFailed(
          error instanceof Error ? error.message : String(error),
        );
        await this.syncStatusRepo.save(syncStatus);
      }

      console.error(
        `[SYNC:${this.syncType.value}] Error in ${this.constructor.name}:`,
        error,
      );
      return err(AppError.UnexpectedError.create(error));
    }
  }

  /**
   * Sync a specific collection type with batched concurrent processing
   * @param sequential - If true, process records sequentially instead of concurrently (prevents race conditions)
   */
  protected async syncCollection(
    curatorId: string,
    collectionType: string,
    useCase: MarginFirehoseUseCase,
    sequential: boolean = false,
  ): Promise<number> {
    let totalProcessed = 0;
    let pageCount = 0;
    const CONCURRENT_BATCH_SIZE = 10; // Process 10 records at a time

    // Use the async generator to fetch all records with automatic pagination
    for await (const recordsResult of this.atProtoRepoService.listAllRecords(
      curatorId,
      collectionType,
      100, // Fetch 100 records per page
    )) {
      // Handle error from service
      if (recordsResult.isErr()) {
        console.error(
          `[SYNC:${this.syncType.value}] Error fetching ${collectionType} records: ${recordsResult.error.message}`,
        );
        break;
      }

      const records = recordsResult.value;
      pageCount++;

      console.log(
        `[SYNC:${this.syncType.value}] Retrieved ${records.length} records from ${collectionType} (page ${pageCount})`,
      );

      // Process in batches of CONCURRENT_BATCH_SIZE
      for (let i = 0; i < records.length; i += CONCURRENT_BATCH_SIZE) {
        const batch = records.slice(i, i + CONCURRENT_BATCH_SIZE);
        const batchNumber = Math.floor(i / CONCURRENT_BATCH_SIZE) + 1;

        console.log(
          `[SYNC:${this.syncType.value}] Processing batch ${batchNumber} (${batch.length} records) from page ${pageCount}${sequential ? ' [SEQUENTIAL]' : ''}...`,
        );

        let results: PromiseSettledResult<boolean>[];

        if (sequential) {
          // Process records one at a time to prevent race conditions
          results = [];
          for (const record of batch) {
            try {
              const result = await this.processRecord(
                record,
                useCase,
                curatorId,
                collectionType,
              );
              results.push({ status: 'fulfilled', value: result });
            } catch (error) {
              results.push({ status: 'rejected', reason: error });
            }
          }
        } else {
          // Process all records in this batch concurrently
          results = await Promise.allSettled(
            batch.map((record) =>
              this.processRecord(record, useCase, curatorId, collectionType),
            ),
          );
        }

        // Count successful processes
        const successCount = results.filter(
          (result) => result.status === 'fulfilled' && result.value === true,
        ).length;

        totalProcessed += successCount;

        console.log(
          `[SYNC:${this.syncType.value}] Batch ${batchNumber}: processed ${successCount}/${batch.length} records`,
        );
      }
    }

    return totalProcessed;
  }

  /**
   * Process a single record from the AT Protocol repository
   */
  private async processRecord(
    record: { uri: string; cid: string; value: any },
    useCase: MarginFirehoseUseCase,
    curatorId: string,
    collectionType: string,
  ): Promise<boolean> {
    try {
      // First, check if this AT URI already exists in our system
      const resolutionResult = await this.atUriResolutionService.resolveAtUri(
        record.uri,
      );

      if (resolutionResult.isErr()) {
        console.warn(
          `[SYNC:${this.syncType.value}] Error resolving AT URI ${record.uri}: ${resolutionResult.error.message}`,
        );
        // Continue processing despite resolution error
      } else if (resolutionResult.value !== null) {
        // Resource already exists, skip processing
        console.log(
          `[SYNC:${this.syncType.value}] Skipping ${collectionType} record ${record.uri} - already exists (type: ${resolutionResult.value.type})`,
        );
        return true; // Count as successful (already processed)
      }

      // Build DTO matching firehose event structure
      const dto = {
        atUri: record.uri,
        cid: record.cid,
        eventType: 'create' as const,
        record: record.value,
      };

      console.log(
        `[SYNC:${this.syncType.value}] Processing ${collectionType} record: ${record.uri}`,
      );

      const result = await useCase.execute(dto);

      if (result.isErr()) {
        console.warn(
          `[SYNC:${this.syncType.value}] Failed to process record ${record.uri}: ${result.error.message}`,
        );
        return false;
      }

      return true;
    } catch (error) {
      console.error(
        `[SYNC:${this.syncType.value}] Error processing record ${record.uri}:`,
        error,
      );
      return false;
    }
  }
}
