import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import {
  IConnectionQueryRepository,
  ConnectionQueryOptions,
  PaginatedConnectionQueryResult,
  ConnectionForUserRawDTO,
  ConnectionForAnnotationRawDTO,
  ConnectionAnchorType,
} from '../../domain/IConnectionQueryRepository';
import { ConnectionQueryService } from './query-services/ConnectionQueryService';
import { ConnectionTypeEnum } from '../../domain/value-objects/ConnectionType';

export class DrizzleConnectionQueryRepository implements IConnectionQueryRepository {
  private connectionQueryService: ConnectionQueryService;

  constructor(private db: PostgresJsDatabase) {
    this.connectionQueryService = new ConnectionQueryService(db);
  }

  async getConnectionsForUrl(
    url: string,
    direction: 'forward' | 'backward' | 'both',
    options: ConnectionQueryOptions,
    anchorType?: ConnectionAnchorType,
  ): Promise<PaginatedConnectionQueryResult<ConnectionForUserRawDTO>> {
    return this.connectionQueryService.getConnectionsForUrlWithDirection(
      url,
      direction,
      options,
      anchorType,
    );
  }

  async getConnectionsForCards(
    cardIds: string[],
    direction: 'forward' | 'backward' | 'both',
    options: ConnectionQueryOptions,
  ): Promise<PaginatedConnectionQueryResult<ConnectionForAnnotationRawDTO>> {
    return this.connectionQueryService.getConnectionsForCards(
      cardIds,
      direction,
      options,
    );
  }

  async getConnectionsForUser(
    curatorId: string,
    options: ConnectionQueryOptions,
  ): Promise<PaginatedConnectionQueryResult<ConnectionForUserRawDTO>> {
    return this.connectionQueryService.getConnectionsForUser(
      curatorId,
      options,
    );
  }

  async getConnectionStatsForCurator(curatorId: string): Promise<{
    total: number;
    byType: Map<ConnectionTypeEnum, number>;
  }> {
    return this.connectionQueryService.getConnectionStatsForCurator(curatorId);
  }

  async hasConnectionForCards(
    curatorId: string,
    cardIds: string[],
  ): Promise<boolean> {
    return this.connectionQueryService.hasConnectionForCards(
      curatorId,
      cardIds,
    );
  }
}
