import { Result } from 'src/shared/core/Result';
import { SyncStatus } from '../SyncStatus';
import { DID } from 'src/modules/user/domain/value-objects/DID';
import { SyncType } from '../value-objects/SyncType';

export interface ISyncStatusRepository {
  findByCuratorIdAndSyncType(
    curatorId: DID,
    syncType: SyncType,
  ): Promise<Result<SyncStatus | null>>;
  findAndLockByCuratorIdAndSyncType(
    curatorId: DID,
    syncType: SyncType,
  ): Promise<Result<SyncStatus | null>>;
  save(syncStatus: SyncStatus): Promise<Result<void>>;
}
