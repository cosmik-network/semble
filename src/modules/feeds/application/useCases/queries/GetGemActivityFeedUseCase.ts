import { Result, ok, err } from '../../../../../shared/core/Result';
import { UseCase } from '../../../../../shared/core/UseCase';
import { UseCaseError } from '../../../../../shared/core/UseCaseError';
import { AppError } from '../../../../../shared/core/AppError';
import { IFeedRepository } from '../../../domain/IFeedRepository';
import { ActivityId } from '../../../domain/value-objects/ActivityId';
import { ActivityTypeEnum } from '../../../domain/value-objects/ActivityType';
import { IProfileService } from '../../../../cards/domain/services/IProfileService';
import {
  ICardQueryRepository,
  UrlCardView,
} from '../../../../cards/domain/ICardQueryRepository';
import { ICollectionRepository } from 'src/modules/cards/domain/ICollectionRepository';
import {
  ICollectionQueryRepository,
  CollectionSortField,
  SortOrder,
} from 'src/modules/cards/domain/ICollectionQueryRepository';
import { CollectionId } from 'src/modules/cards/domain/value-objects/CollectionId';
import { UrlType } from '../../../../cards/domain/value-objects/UrlType';
import {
  GetGlobalFeedResponse,
  FeedItem,
  ActivitySource,
  TagMatch,
  CardCollectedFeedItem,
} from '@semble/types';
import { CollectionAccessType } from '../../../../cards/domain/Collection';
import { ProfileEnricher } from '../../../../cards/application/services/ProfileEnricher';
import { CardCollectedMetadata } from '../../../domain/FeedActivity';
import { toAnnotationCardDTO } from '../../services/AnnotationCardDto';

export interface GetGemActivityFeedQuery {
  callingUserId?: string;
  page?: number;
  limit?: number;
  beforeActivityId?: string; // For cursor-based pagination
  urlType?: string; // Filter by URL type
  source?: ActivitySource; // Filter by activity source
  activityTypes?: string[]; // Filter by activity types
  includeKnownBots?: boolean; // Include known bots in feed (default: false)
  tags?: string[]; // Filter to activities whose collections are tagged (description) with the tag
  tagMatch?: TagMatch; // How multiple tags combine (default: ANY)
}

// Use the shared API type directly
export type GetGemActivityFeedResult = GetGlobalFeedResponse;

export class ValidationError extends UseCaseError {
  constructor(message: string) {
    super(message);
  }
}

export class GetGemActivityFeedUseCase implements UseCase<
  GetGemActivityFeedQuery,
  Result<GetGemActivityFeedResult, ValidationError | AppError.UnexpectedError>
> {
  constructor(
    private feedRepository: IFeedRepository,
    private profileService: IProfileService,
    private cardQueryRepository: ICardQueryRepository,
    private collectionRepository: ICollectionRepository,
    private collectionQueryRepository: ICollectionQueryRepository,
  ) {}

  async execute(
    query: GetGemActivityFeedQuery,
  ): Promise<
    Result<GetGemActivityFeedResult, ValidationError | AppError.UnexpectedError>
  > {
    try {
      // Set defaults and validate
      const page = query.page || 1;
      const limit = Math.min(query.limit || 20, 100); // Cap at 100

      const searchText = '💎 2025';
      // Search for collections using the query repository
      const collectionsResult =
        await this.collectionQueryRepository.searchCollections({
          page: 1,
          limit: 100, // Get up to 100 collections
          sortBy: CollectionSortField.CREATED_AT,
          sortOrder: SortOrder.DESC,
          searchText: searchText,
        });

      if (collectionsResult.totalCount === 0) {
        // No collections found, return empty feed
        return ok({
          activities: [],
          pagination: {
            currentPage: page,
            totalPages: 1,
            totalCount: 0,
            hasMore: false,
            limit,
          },
        });
      }

      // Convert collection DTOs to CollectionId domain objects
      const collectionIds: CollectionId[] = [];
      for (const collectionDto of collectionsResult.items) {
        const collectionIdResult = CollectionId.createFromString(
          collectionDto.id,
        );
        if (collectionIdResult.isOk()) {
          collectionIds.push(collectionIdResult.value);
        }
      }

      // If no valid collection IDs, return empty feed
      if (collectionIds.length === 0) {
        return ok({
          activities: [],
          pagination: {
            currentPage: page,
            totalPages: 1,
            totalCount: 0,
            hasMore: false,
            limit,
          },
        });
      }

      let beforeActivityId: ActivityId | undefined;
      if (query.beforeActivityId) {
        const activityIdResult = ActivityId.createFromString(
          query.beforeActivityId,
        );
        if (activityIdResult.isErr()) {
          return err(
            new ValidationError(
              `Invalid beforeActivityId: ${activityIdResult.error.message}`,
            ),
          );
        }
        beforeActivityId = activityIdResult.value;
      }

      // Parse urlType if provided
      let urlType: UrlType | undefined;
      if (query.urlType) {
        urlType = query.urlType as UrlType;
      }

      // Parse activityTypes if provided
      let activityTypes: ActivityTypeEnum[] | undefined;
      if (query.activityTypes && query.activityTypes.length > 0) {
        activityTypes = query.activityTypes as ActivityTypeEnum[];
      }

      // Fetch activities from repository using gems feed
      const feedResult = await this.feedRepository.getGemsFeed(collectionIds, {
        page,
        limit,
        beforeActivityId,
        urlType,
        source: query.source,
        activityTypes,
        includeKnownBots: query.includeKnownBots,
        tags: query.tags,
        tagMatch: query.tagMatch,
      });

      if (feedResult.isErr()) {
        return err(AppError.UnexpectedError.create(feedResult.error));
      }

      const feed = feedResult.value;

      // Get unique actor IDs for profile enrichment
      const actorIds = [
        ...new Set(feed.activities.map((activity) => activity.actorId.value)),
      ];

      // Fetch profiles for all actors using ProfileEnricher
      const profileEnricher = new ProfileEnricher(this.profileService);
      const actorProfilesResult = await profileEnricher.buildProfileMap(
        actorIds,
        undefined, // No calling user for actor profiles
        {
          skipFailures: true,
          includeFallback: true,
          mapToUser: false, // Use inline profile (without isFollowing)
        },
      );

      if (actorProfilesResult.isErr()) {
        return err(AppError.UnexpectedError.create(actorProfilesResult.error));
      }

      const actorProfiles = actorProfilesResult.value;

      // Get unique card IDs for hydration
      const cardIds = [
        ...new Set(
          feed.activities
            .filter((activity) => activity.cardCollected)
            .map(
              (activity) => (activity.metadata as CardCollectedMetadata).cardId,
            ),
        ),
      ];

      // Hydrate card data and fetch card authors
      const cardDataMap = new Map<string, UrlCardView>();
      const cardViews = await Promise.all(
        cardIds.map((cardId) =>
          this.cardQueryRepository.getUrlCardView(cardId, query.callingUserId),
        ),
      );
      cardIds.forEach((cardId, idx) => {
        const cardView = cardViews[idx];
        if (cardView) {
          cardDataMap.set(cardId, cardView);
        }
      });

      // Collected annotation cards don't appear in the URL view map —
      // hydrate those via the annotation view lookup
      const annotationViewMap =
        await this.cardQueryRepository.getBatchAnnotationCardViews(
          cardIds.filter((cardId) => !cardDataMap.has(cardId)),
        );

      // Get unique card author IDs
      const cardAuthorIds = [
        ...new Set([
          ...Array.from(cardDataMap.values()).map((card) => card.authorId),
          ...Array.from(annotationViewMap.values()).map(
            (card) => card.authorId,
          ),
        ]),
      ];

      // Fetch card author profiles using ProfileEnricher
      const cardAuthorProfilesResult = await profileEnricher.buildProfileMap(
        cardAuthorIds,
        query.callingUserId,
        {
          skipFailures: true, // Skip cards with failed author profiles
          mapToUser: false, // Use inline profile (without isFollowing)
        },
      );

      if (cardAuthorProfilesResult.isErr()) {
        return err(
          AppError.UnexpectedError.create(cardAuthorProfilesResult.error),
        );
      }

      const cardAuthorProfiles = cardAuthorProfilesResult.value;

      // Get collection data for activities that have collections
      const collectionIdStrings = [
        ...new Set(
          feed.activities
            .filter(
              (activity) =>
                activity.cardCollected &&
                (activity.metadata as CardCollectedMetadata).collectionIds,
            )
            .flatMap(
              (activity) =>
                (activity.metadata as CardCollectedMetadata).collectionIds ||
                [],
            ),
        ),
      ];

      // Fetch all collections first (without author data)
      const collectionResults = await Promise.all(
        collectionIdStrings.map(async (collectionId) => {
          const collectionIdResult =
            CollectionId.createFromString(collectionId);
          if (collectionIdResult.isErr()) {
            return null; // Skip invalid collection IDs
          }
          const collectionResult = await this.collectionRepository.findById(
            collectionIdResult.value,
          );
          if (collectionResult.isErr() || !collectionResult.value) {
            return null;
          }

          const collection = collectionResult.value;
          const uri = collection.publishedRecordId?.uri;

          // Get the card IDs in this collection
          const cardIds = new Set(
            collection.cardIds.map((cardId) => cardId.getStringValue()),
          );

          return {
            id: collection.collectionId.getStringValue(),
            uri,
            name: collection.name.toString(),
            description: collection.description?.toString(),
            accessType: collection.accessType,
            authorId: collection.authorId.value,
            cardCount: collection.cardCount,
            createdAt: collection.createdAt.toISOString(),
            updatedAt: collection.updatedAt.toISOString(),
            cardIds,
            collectionId,
          };
        }),
      );

      const validCollections = collectionResults.filter(
        (result) => result !== null,
      );

      // Get unique collection author IDs
      const collectionAuthorIds = [
        ...new Set(validCollections.map((c) => c.authorId)),
      ];

      // Batch fetch collection author profiles using ProfileEnricher
      const collectionAuthorProfilesResult =
        await profileEnricher.buildProfileMap(
          collectionAuthorIds,
          query.callingUserId,
          {
            skipFailures: true, // Skip collections with failed author profiles
            mapToUser: false, // Use inline profile (without isFollowing)
          },
        );

      if (collectionAuthorProfilesResult.isErr()) {
        return err(
          AppError.UnexpectedError.create(collectionAuthorProfilesResult.error),
        );
      }

      const collectionAuthorProfiles = collectionAuthorProfilesResult.value;

      // Build collection data map with enriched author data
      const collectionDataMap = new Map<
        string,
        {
          id: string;
          uri?: string;
          name: string;
          description?: string;
          accessType: CollectionAccessType;
          author: {
            id: string;
            name: string;
            handle: string;
            avatarUrl?: string;
            bannerUrl?: string;
            description?: string;
          };
          cardCount: number;
          createdAt: string;
          updatedAt: string;
          cardIds: Set<string>; // Track which cards are in this collection
        }
      >();

      validCollections.forEach((result) => {
        const author = collectionAuthorProfiles.get(result.authorId);
        if (!author) {
          return; // Skip collections with missing author profiles
        }

        collectionDataMap.set(result.collectionId, {
          id: result.id,
          uri: result.uri,
          name: result.name,
          description: result.description,
          accessType: result.accessType,
          author: {
            id: author.id,
            name: author.name,
            handle: author.handle,
            avatarUrl: author.avatarUrl,
            bannerUrl: author.bannerUrl,
            description: author.description,
          },
          cardCount: result.cardCount,
          createdAt: result.createdAt,
          updatedAt: result.updatedAt,
          cardIds: result.cardIds,
        });
      });

      // Transform activities to FeedItem
      const feedItems: FeedItem[] = [];
      for (const activity of feed.activities) {
        if (!activity.cardCollected) {
          continue; // Skip non-card-collected activities
        }

        const actor = actorProfiles.get(activity.actorId.value);
        const metadata = activity.metadata as CardCollectedMetadata;
        const cardView = cardDataMap.get(metadata.cardId);
        const annotationView = cardView
          ? undefined
          : annotationViewMap.get(metadata.cardId);

        if (!actor || (!cardView && !annotationView)) {
          continue; // Skip if we can't hydrate required data
        }

        // Get card author
        const cardAuthor = cardAuthorProfiles.get(
          (cardView ?? annotationView)!.authorId,
        );
        if (!cardAuthor) {
          continue; // Skip if we can't get card author
        }

        // Transform UrlCardView to UrlCardDTO, or AnnotationCardView to
        // the annotation card shape
        const cardDTO = cardView
          ? {
              id: cardView.id,
              type: 'URL' as const,
              url: cardView.url,
              uri: cardView.uri,
              cardContent: {
                url: cardView.cardContent.url,
                title: cardView.cardContent.title,
                description: cardView.cardContent.description,
                author: cardView.cardContent.author,
                publishedDate:
                  cardView.cardContent.publishedDate?.toISOString(),
                siteName: cardView.cardContent.siteName,
                imageUrl: cardView.cardContent.imageUrl,
                type: cardView.cardContent.type,
                retrievedAt: cardView.cardContent.retrievedAt?.toISOString(),
                doi: cardView.cardContent.doi,
                isbn: cardView.cardContent.isbn,
              },
              libraryCount: cardView.libraryCount,
              urlLibraryCount: cardView.urlLibraryCount,
              urlInLibrary: cardView.urlInLibrary,
              createdAt: cardView.createdAt.toISOString(),
              updatedAt: cardView.updatedAt.toISOString(),
              author: cardAuthor,
              note: cardView.note,
            }
          : toAnnotationCardDTO(annotationView!, cardAuthor);

        const collections = (metadata.collectionIds || [])
          .map((collectionId) => collectionDataMap.get(collectionId))
          .filter((collection) => !!collection)
          .filter((collection) => collection.cardIds.has(metadata.cardId))
          .map((collection) => ({
            id: collection.id,
            uri: collection.uri,
            name: collection.name,
            description: collection.description,
            accessType: collection.accessType,
            author: collection.author,
            cardCount: collection.cardCount,
            createdAt: collection.createdAt,
            updatedAt: collection.updatedAt,
          }));

        // For gems feed, exclude the entire activity if the card is no longer in any gem collections
        if (collections.length === 0) {
          continue; // Skip this activity entirely
        }

        feedItems.push({
          id: activity.activityId.getStringValue(),
          activityType: 'CARD_COLLECTED' as const,
          user: actor,
          card: cardDTO,
          createdAt: activity.createdAt,
          collections,
        } as CardCollectedFeedItem);
      }

      return ok({
        activities: feedItems,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil((feed.totalCount ?? 0) / limit),
          totalCount: feed.totalCount ?? 0,
          hasMore: feed.hasMore,
          limit,
          nextCursor: feed.nextCursor?.getStringValue(),
        },
      });
    } catch (error) {
      return err(AppError.UnexpectedError.create(error));
    }
  }
}
