import { err, Result } from 'src/shared/core/Result';
import { UseCase } from 'src/shared/core/UseCase';
import { IAtUriResolutionService } from '../../../domain/services/IAtUriResolutionService';
import { IIdentityResolutionService } from '../../../../atproto/domain/services/IIdentityResolutionService';
import { DIDOrHandle } from '../../../../atproto/domain/DIDOrHandle';
import { ATUri } from '../../../../atproto/domain/ATUri';
import {
  GetCollectionPageUseCase,
  GetCollectionPageResult,
  CollectionNotFoundError,
  ValidationError,
} from './GetCollectionPageUseCase';
import {
  CardSortField,
  SortOrder,
} from 'src/modules/cards/domain/ICardQueryRepository';
import { UrlType } from '../../../domain/value-objects/UrlType';
import { CardTypeEnum } from '../../../domain/value-objects/CardType';

export interface GetCollectionPageByAtUriQuery {
  handle: string;
  recordKey: string;
  callingUserId?: string;
  page?: number;
  limit?: number;
  sortBy?: CardSortField;
  sortOrder?: SortOrder;
  urlType?: UrlType;
  cardTypes?: CardTypeEnum[];
}

export class GetCollectionPageByAtUriUseCase implements UseCase<
  GetCollectionPageByAtUriQuery,
  Result<GetCollectionPageResult>
> {
  constructor(
    private identityResolutionService: IIdentityResolutionService,
    private atUriResolutionService: IAtUriResolutionService,
    private getCollectionPageUseCase: GetCollectionPageUseCase,
    private collectionString: string,
    private marginCollectionString: string,
  ) {}

  async execute(
    query: GetCollectionPageByAtUriQuery,
  ): Promise<Result<GetCollectionPageResult>> {
    // First resolve the handle to a DID
    const identifierResult = DIDOrHandle.create(query.handle);
    if (identifierResult.isErr()) {
      // A malformed handle is bad client input, not a server fault.
      return err(
        new ValidationError(
          `Invalid handle: ${identifierResult.error.message}`,
        ),
      );
    }

    const didResult = await this.identityResolutionService.resolveToDID(
      identifierResult.value,
    );
    if (didResult.isErr()) {
      // A handle that can't be resolved means the collection's owner doesn't
      // exist, so the collection itself can't be found.
      return err(new CollectionNotFoundError('Collection not found'));
    }

    // Construct both NSID variants up front and resolve them concurrently.
    // The old Cosmik-first sequential fallback cost a full extra resolution
    // round-trip for every margin-namespace collection; resolution is now a
    // single indexed query, so running both in parallel is cheaper than the
    // sequential miss path and never slower than the hit path.
    const atUriResult = ATUri.fromParts(
      didResult.value,
      this.collectionString,
      query.recordKey,
    );
    if (atUriResult.isErr()) {
      return err(
        new Error(`Failed to construct AT URI: ${atUriResult.error.message}`),
      );
    }

    const marginAtUriResult = ATUri.fromParts(
      didResult.value,
      this.marginCollectionString,
      query.recordKey,
    );
    if (marginAtUriResult.isErr()) {
      return err(
        new Error(
          `Failed to construct Margin AT URI: ${marginAtUriResult.error.message}`,
        ),
      );
    }

    const [cosmikIdResult, marginIdResult] = await Promise.all([
      this.atUriResolutionService.resolveCollectionId(atUriResult.value.value),
      this.atUriResolutionService.resolveCollectionId(
        marginAtUriResult.value.value,
      ),
    ]);

    // Cosmik namespace takes precedence; Margin is the fallback.
    let collectionId: string | null = null;
    if (cosmikIdResult.isErr()) {
      return err(cosmikIdResult.error);
    }
    collectionId = cosmikIdResult.value?.getStringValue() ?? null;

    if (!collectionId) {
      if (marginIdResult.isErr()) {
        return err(marginIdResult.error);
      }
      collectionId = marginIdResult.value?.getStringValue() ?? null;
    }

    if (!collectionId) {
      return err(
        new CollectionNotFoundError('Collection not found for AT URI'),
      );
    }

    // Delegate to the existing use case
    return this.getCollectionPageUseCase.execute({
      collectionId,
      callingUserId: query.callingUserId,
      page: query.page,
      limit: query.limit,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
      urlType: query.urlType,
      cardTypes: query.cardTypes,
    });
  }
}
