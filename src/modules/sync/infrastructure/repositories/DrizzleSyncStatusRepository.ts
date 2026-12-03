import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { and, eq } from 'drizzle-orm';
import { ISyncStatusRepository } from '../../domain/repositories/ISyncStatusRepository';
import { SyncStatus } from '../../domain/SyncStatus';
import { DID } from 'src/modules/user/domain/value-objects/DID';
import { SyncState } from '../../domain/value-objects/SyncState';
import { SyncType } from '../../domain/value-objects/SyncType';
import { syncStatuses } from './schema/syncStatus.sql';
import { UniqueEntityID } from 'src/shared/domain/UniqueEntityID';
import { err, ok, Result } from 'src/shared/core/Result';

export class DrizzleSyncStatusRepository implements ISyncStatusRepository {
  constructor(private db: PostgresJsDatabase) {}

  async findByCuratorIdAndSyncType(
    curatorId: DID,
    syncType: SyncType,
  ): Promise<Result<SyncStatus | null>> {
    try {
      const result = await this.db
        .select()
        .from(syncStatuses)
        .where(
          and(
            eq(syncStatuses.curatorId, curatorId.value),
            eq(syncStatuses.syncType, syncType.value),
          ),
        )
        .limit(1);

      return this.hydrate(result[0]);
    } catch (error: any) {
      return err(error);
    }
  }

  async findAndLockByCuratorIdAndSyncType(
    curatorId: DID,
    syncType: SyncType,
  ): Promise<Result<SyncStatus | null>> {
    try {
      const result = await this.db
        .select()
        .from(syncStatuses)
        .where(
          and(
            eq(syncStatuses.curatorId, curatorId.value),
            eq(syncStatuses.syncType, syncType.value),
          ),
        )
        .for('update')
        .limit(1);

      return this.hydrate(result[0]);
    } catch (error: any) {
      return err(error);
    }
  }

  async save(syncStatus: SyncStatus): Promise<Result<void>> {
    try {
      await this.db
        .insert(syncStatuses)
        .values({
          id: syncStatus.syncStatusId.toString(),
          curatorId: syncStatus.curatorId.value,
          syncType: syncStatus.syncType.value,
          syncState: syncStatus.syncState.value,
          lastSyncedAt: syncStatus.lastSyncedAt ?? null,
          lastSyncAttemptAt: syncStatus.lastSyncAttemptAt ?? null,
          syncErrorMessage: syncStatus.syncErrorMessage ?? null,
          recordsProcessed: syncStatus.recordsProcessed ?? null,
          createdAt: syncStatus.createdAt,
          updatedAt: syncStatus.updatedAt,
        })
        .onConflictDoUpdate({
          target: [syncStatuses.curatorId, syncStatuses.syncType],
          set: {
            syncState: syncStatus.syncState.value,
            lastSyncedAt: syncStatus.lastSyncedAt ?? null,
            lastSyncAttemptAt: syncStatus.lastSyncAttemptAt ?? null,
            syncErrorMessage: syncStatus.syncErrorMessage ?? null,
            recordsProcessed: syncStatus.recordsProcessed ?? null,
            updatedAt: syncStatus.updatedAt,
          },
        });

      return ok(undefined);
    } catch (error: any) {
      return err(error);
    }
  }

  private hydrate(
    data: typeof syncStatuses.$inferSelect | undefined,
  ): Result<SyncStatus | null> {
    if (!data) {
      return ok(null);
    }

    // Create sync state value object
    const syncStateResult = SyncState.create(data.syncState);
    if (syncStateResult.isErr()) {
      return err(syncStateResult.error);
    }

    // Create sync type value object
    const syncTypeResult = SyncType.create(data.syncType);
    if (syncTypeResult.isErr()) {
      return err(syncTypeResult.error);
    }

    // Rehydrate curator DID
    const curatorIdResult = DID.create(data.curatorId);
    if (curatorIdResult.isErr()) {
      return err(curatorIdResult.error);
    }

    // Create sync status entity
    const syncStatusResult = SyncStatus.create(
      {
        curatorId: curatorIdResult.value,
        syncType: syncTypeResult.value,
        syncState: syncStateResult.value,
        lastSyncedAt: data.lastSyncedAt ?? undefined,
        lastSyncAttemptAt: data.lastSyncAttemptAt ?? undefined,
        syncErrorMessage: data.syncErrorMessage ?? undefined,
        recordsProcessed: data.recordsProcessed ?? undefined,
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      },
      new UniqueEntityID(data.id),
    );

    if (syncStatusResult.isErr()) {
      return err(syncStatusResult.error);
    }

    return ok(syncStatusResult.value);
  }
}
