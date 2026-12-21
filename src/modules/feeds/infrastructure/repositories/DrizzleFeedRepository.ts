import {
  eq,
  desc,
  lt,
  count,
  sql,
  and,
  or,
  gte,
  inArray,
  notInArray,
} from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import {
  IFeedRepository,
  FeedQueryOptions,
  PaginatedFeedResult,
} from '../../domain/IFeedRepository';
import { FeedActivity } from '../../domain/FeedActivity';
import { ActivityId } from '../../domain/value-objects/ActivityId';
import { feedActivities } from './schema/feedActivity.sql';
import { followingFeedItems } from './schema/followingFeedItem.sql';
import { collections } from '../../../cards/infrastructure/repositories/schema/collection.sql';
import {
  FeedActivityMapper,
  FeedActivityDTO,
} from './mappers/FeedActivityMapper';
import { Result, ok, err } from '../../../../shared/core/Result';
import { CollectionId } from '../../../cards/domain/value-objects/CollectionId';
import { CuratorId } from '../../../cards/domain/value-objects/CuratorId';
import { CardId } from '../../../cards/domain/value-objects/CardId';
import { ActivityTypeEnum } from '../../domain/value-objects/ActivityType';
import { UrlType } from '../../../cards/domain/value-objects/UrlType';
import {
  ActivitySource,
  TagMatch,
  normalizeTag,
  sqlTagBoundaryPattern,
} from '@semble/types';
import { KNOWN_BOT_DIDS } from '../../../../shared/constants/knownBots';

export class DrizzleFeedRepository implements IFeedRepository {
  /** tag -> tagged collection ids + expiry. Tag→collection membership changes
   *  only when a description is written, so a short TTL amortizes the
   *  description regex scan across feed requests. */
  private tagCollectionIdsCache = new Map<
    string,
    { ids: string[]; expiresAt: number }
  >();

  private static TAG_COLLECTION_IDS_TTL_MS = 60_000;

  /** Tag-filtered feeds currently serve only the temporary "picks of 2026"
   *  recap feature, whose content starts around Dec 10 2026. The floor caps
   *  how far the newest-first walk can scan for sparse tags. Drop it if tags
   *  become a general feature. */
  private static TAG_FILTER_CREATED_AT_FLOOR = new Date('2026-12-10T00:00:00Z');

  constructor(
    private db: PostgresJsDatabase,
    tagCollectionIdsTtlMs: number = DrizzleFeedRepository.TAG_COLLECTION_IDS_TTL_MS,
  ) {
    this.tagCollectionIdsTtlMs = tagCollectionIdsTtlMs;
  }

  private readonly tagCollectionIdsTtlMs: number;

  /**
   * Ids of collections whose description carries the tag. One regex scan of
   * the (small) collections table per tag per TTL window.
   */
  private async getTagCollectionIds(tag: string): Promise<string[]> {
    const cached = this.tagCollectionIdsCache.get(tag);
    if (cached && cached.expiresAt > Date.now()) return cached.ids;

    const rows = await this.db
      .select({ id: collections.id })
      .from(collections)
      .where(sql`${collections.description} ~* ${sqlTagBoundaryPattern(tag)}`);

    const ids = rows.map((row) => row.id);
    this.tagCollectionIdsCache.set(tag, {
      ids,
      expiresAt: Date.now() + this.tagCollectionIdsTtlMs,
    });
    return ids;
  }

  /**
   * Tag filter: activities whose collections include one tagged (via
   * description) with the tag. Resolves tags to tagged collection ids (TTL
   * cached), then matches the ids against the activity's denormalized
   * metadata collectionIds — a containment check the
   * feed_activities_collection_ids_gin index accelerates. Only
   * CARD_COLLECTED activities carry collectionIds, so other activity types
   * never match.
   */
  private async buildTagFilter(
    tags: string[] | undefined,
    tagMatch: TagMatch | undefined,
  ): Promise<SQL | undefined> {
    const normalizedTags = (tags ?? [])
      .map((tag) => normalizeTag(tag))
      .filter((tag) => tag.length > 0);
    if (normalizedTags.length === 0) return undefined;

    const idSets = await Promise.all(
      normalizedTags.map((tag) => this.getTagCollectionIds(tag)),
    );

    // A tag matching no collections matches no activities — under ALL every
    // tag must match, under ANY at least one non-empty set must remain.
    if (tagMatch === 'ALL' && idSets.some((ids) => ids.length === 0)) {
      return sql`false`;
    }
    const nonEmptySets = idSets.filter((ids) => ids.length > 0);
    if (nonEmptySets.length === 0) return sql`false`;

    const perTag = (ids: string[]): SQL => {
      const idsLiteral = `{${ids.map((id) => `"${id}"`).join(',')}}`;
      return sql`(${feedActivities.metadata} -> 'collectionIds') ?| ${idsLiteral}::text[]`;
    };

    const tagCondition =
      tagMatch === 'ALL'
        ? and(...nonEmptySets.map(perTag))
        : or(...nonEmptySets.map(perTag));
    return and(
      gte(
        feedActivities.createdAt,
        DrizzleFeedRepository.TAG_FILTER_CREATED_AT_FLOOR,
      ),
      tagCondition,
    );
  }

  async addActivity(activity: FeedActivity): Promise<Result<void>> {
    try {
      const dto = FeedActivityMapper.toPersistence(activity);

      await this.db.insert(feedActivities).values({
        id: dto.id,
        actorId: dto.actorId,
        cardId: dto.cardId,
        connectionId: dto.connectionId,
        type: dto.type,
        metadata: dto.metadata,
        urlType: dto.urlType,
        source: dto.source,
        createdAt: dto.createdAt,
      });

      return ok(undefined);
    } catch (error) {
      return err(error as Error);
    }
  }

  async getGlobalFeed(
    options: FeedQueryOptions,
  ): Promise<Result<PaginatedFeedResult>> {
    try {
      const { page, limit, beforeActivityId } = options;
      const offset = (page - 1) * limit;

      // Build query conditionally
      let activitiesResult: Array<{
        id: string;
        actorId: string;
        cardId: string | null;
        connectionId: string | null;
        type: string;
        metadata: any;
        urlType: string | null;
        source: string | null;
        createdAt: Date;
      }>;

      // Build where conditions
      const whereConditions = [];
      if (options.activityTypes && options.activityTypes.length > 0) {
        if (options.activityTypes.length === 1) {
          whereConditions.push(
            eq(feedActivities.type, options.activityTypes[0]!),
          );
        } else {
          whereConditions.push(
            inArray(feedActivities.type, options.activityTypes),
          );
        }
      }
      if (options.urlType) {
        whereConditions.push(eq(feedActivities.urlType, options.urlType));
      }
      if (options.source) {
        if (options.source === ActivitySource.SEMBLE) {
          // Semble content has source IS NULL
          whereConditions.push(sql`${feedActivities.source} IS NULL`);
        } else {
          // Direct match for other sources (e.g., ActivitySource.MARGIN)
          whereConditions.push(eq(feedActivities.source, options.source));
        }
      }
      // Filter out known bots by default (unless explicitly included)
      if (!options.includeKnownBots && KNOWN_BOT_DIDS.length > 0) {
        whereConditions.push(
          notInArray(feedActivities.actorId, KNOWN_BOT_DIDS),
        );
      }
      // Filter by actor DIDs if provided (empty array = no filter)
      if (options.actorIds && options.actorIds.length > 0) {
        whereConditions.push(inArray(feedActivities.actorId, options.actorIds));
      }
      const tagFilter = await this.buildTagFilter(
        options.tags,
        options.tagMatch,
      );
      if (tagFilter) {
        whereConditions.push(tagFilter);
      }

      // Fetch limit + 1 rows to determine hasMore without an expensive COUNT(*)
      if (beforeActivityId) {
        // Get the timestamp of the beforeActivityId
        const beforeActivity = await this.db
          .select({ createdAt: feedActivities.createdAt })
          .from(feedActivities)
          .where(eq(feedActivities.id, beforeActivityId.getStringValue()))
          .limit(1);

        if (beforeActivity.length > 0) {
          const conditions = [
            lt(feedActivities.createdAt, beforeActivity[0]!.createdAt),
            ...whereConditions,
          ];
          activitiesResult = await this.db
            .select()
            .from(feedActivities)
            .where(conditions.length > 1 ? and(...conditions) : conditions[0])
            .orderBy(desc(feedActivities.createdAt), desc(feedActivities.id))
            .limit(limit + 1);
        } else {
          // If beforeActivityId doesn't exist, return empty result
          activitiesResult = [];
        }
      } else {
        // Regular pagination without cursor
        const query = this.db.select().from(feedActivities);

        if (whereConditions.length > 0) {
          query.where(
            whereConditions.length > 1
              ? and(...whereConditions)
              : whereConditions[0],
          );
        }

        activitiesResult = await query
          .orderBy(desc(feedActivities.createdAt), desc(feedActivities.id))
          .limit(limit + 1)
          .offset(offset);
      }

      // Determine if there are more activities from the extra row
      const hasMore = activitiesResult.length > limit;
      if (hasMore) {
        activitiesResult = activitiesResult.slice(0, limit);
      }

      // Map to domain objects
      const activities: FeedActivity[] = [];
      for (const activityData of activitiesResult) {
        const dto: FeedActivityDTO = {
          id: activityData.id,
          actorId: activityData.actorId,
          cardId: activityData.cardId || undefined,
          connectionId: activityData.connectionId || undefined,
          type: activityData.type,
          metadata: activityData.metadata as any,
          urlType: activityData.urlType || undefined,
          source: activityData.source || undefined,
          createdAt: activityData.createdAt,
        };

        const domainResult = FeedActivityMapper.toDomain(dto);
        if (domainResult.isErr()) {
          return err(domainResult.error);
        }

        activities.push(domainResult.value);
      }

      // Set next cursor if there are more activities
      let nextCursor: ActivityId | undefined;
      if (hasMore && activities.length > 0) {
        const lastActivity = activities[activities.length - 1]!;
        nextCursor = lastActivity.activityId;
      }

      return ok({
        activities,
        hasMore,
        nextCursor,
      });
    } catch (error) {
      return err(error as Error);
    }
  }

  async getGemsFeed(
    collectionIds: CollectionId[],
    options: FeedQueryOptions,
  ): Promise<Result<PaginatedFeedResult>> {
    try {
      const { page, limit, beforeActivityId } = options;
      const offset = (page - 1) * limit;
      const collectionIdStrings = collectionIds.map((id) =>
        id.getStringValue(),
      );

      // Handle empty collection IDs array
      if (collectionIdStrings.length === 0) {
        return ok({
          activities: [],
          totalCount: 0,
          hasMore: false,
          nextCursor: undefined,
        });
      }

      // Build query conditionally
      let activitiesResult: Array<{
        id: string;
        actorId: string;
        cardId: string | null;
        connectionId: string | null;
        type: string;
        metadata: any;
        urlType: string | null;
        source: string | null;
        createdAt: Date;
      }>;

      // Build where conditions for gems feed
      const whereConditions = [];
      if (options.activityTypes && options.activityTypes.length > 0) {
        if (options.activityTypes.length === 1) {
          whereConditions.push(
            eq(feedActivities.type, options.activityTypes[0]!),
          );
        } else {
          whereConditions.push(
            inArray(feedActivities.type, options.activityTypes),
          );
        }
      }
      if (options.urlType) {
        whereConditions.push(eq(feedActivities.urlType, options.urlType));
      }
      if (options.source) {
        if (options.source === ActivitySource.SEMBLE) {
          // Semble content has source IS NULL
          whereConditions.push(sql`${feedActivities.source} IS NULL`);
        } else {
          // Direct match for other sources (e.g., ActivitySource.MARGIN)
          whereConditions.push(eq(feedActivities.source, options.source));
        }
      }
      // Filter out known bots by default (unless explicitly included)
      if (!options.includeKnownBots && KNOWN_BOT_DIDS.length > 0) {
        whereConditions.push(
          notInArray(feedActivities.actorId, KNOWN_BOT_DIDS),
        );
      }

      // Tag filter (tagged collections membership) if provided
      const tagFilter = await this.buildTagFilter(
        options.tags,
        options.tagMatch,
      );
      if (tagFilter) {
        whereConditions.push(tagFilter);
      }

      // Create the JSON array condition using jsonb_array_elements_text
      const arrayLiteral = `{${collectionIdStrings.map((id) => `"${id}"`).join(',')}}`;
      const jsonArrayCondition = sql`EXISTS (
        SELECT 1 FROM jsonb_array_elements_text(${feedActivities.metadata}->'collectionIds') AS collection_id
        WHERE collection_id = ANY(${arrayLiteral}::text[])
      )`;

      if (beforeActivityId) {
        // Get the timestamp of the beforeActivityId
        const beforeActivity = await this.db
          .select({ createdAt: feedActivities.createdAt })
          .from(feedActivities)
          .where(eq(feedActivities.id, beforeActivityId.getStringValue()))
          .limit(1);

        if (beforeActivity.length > 0) {
          const conditions = [
            lt(feedActivities.createdAt, beforeActivity[0]!.createdAt),
            jsonArrayCondition,
            ...whereConditions,
          ];
          activitiesResult = await this.db
            .select()
            .from(feedActivities)
            .where(and(...conditions))
            .orderBy(desc(feedActivities.createdAt), desc(feedActivities.id))
            .limit(limit);
        } else {
          // If beforeActivityId doesn't exist, return empty result
          activitiesResult = [];
        }
      } else {
        // Regular pagination without cursor
        const conditions = [jsonArrayCondition, ...whereConditions];
        activitiesResult = await this.db
          .select()
          .from(feedActivities)
          .where(conditions.length > 1 ? and(...conditions) : conditions[0])
          .orderBy(desc(feedActivities.createdAt), desc(feedActivities.id))
          .limit(limit)
          .offset(offset);
      }

      // Get total count with same filter
      const conditions = [jsonArrayCondition];
      if (options.urlType) {
        conditions.push(eq(feedActivities.urlType, options.urlType));
      }

      const totalCountResult = await this.db
        .select({ count: count() })
        .from(feedActivities)
        .where(conditions.length > 1 ? and(...conditions) : conditions[0]);

      const totalCount = totalCountResult[0]?.count || 0;

      // Map to domain objects
      const activities: FeedActivity[] = [];
      for (const activityData of activitiesResult) {
        const dto: FeedActivityDTO = {
          id: activityData.id,
          actorId: activityData.actorId,
          cardId: activityData.cardId || undefined,
          connectionId: activityData.connectionId || undefined,
          type: activityData.type,
          metadata: activityData.metadata as any,
          urlType: activityData.urlType || undefined,
          source: activityData.source || undefined,
          createdAt: activityData.createdAt,
        };

        const domainResult = FeedActivityMapper.toDomain(dto);
        if (domainResult.isErr()) {
          return err(domainResult.error);
        }

        activities.push(domainResult.value);
      }

      // Determine if there are more activities
      const hasMore = offset + activities.length < totalCount;

      // Set next cursor if there are more activities
      let nextCursor: ActivityId | undefined;
      if (hasMore && activities.length > 0) {
        const lastActivity = activities[activities.length - 1]!;
        nextCursor = lastActivity.activityId;
      }

      return ok({
        activities,
        totalCount,
        hasMore,
        nextCursor,
      });
    } catch (error) {
      return err(error as Error);
    }
  }

  async findById(activityId: ActivityId): Promise<Result<FeedActivity | null>> {
    try {
      const activityResult = await this.db
        .select()
        .from(feedActivities)
        .where(eq(feedActivities.id, activityId.getStringValue()))
        .limit(1);

      if (activityResult.length === 0) {
        return ok(null);
      }

      const activityData = activityResult[0]!;
      const dto: FeedActivityDTO = {
        id: activityData.id,
        actorId: activityData.actorId,
        cardId: activityData.cardId || undefined,
        type: activityData.type,
        metadata: activityData.metadata as any,
        urlType: activityData.urlType || undefined,
        createdAt: activityData.createdAt,
      };

      const domainResult = FeedActivityMapper.toDomain(dto);
      if (domainResult.isErr()) {
        return err(domainResult.error);
      }

      return ok(domainResult.value);
    } catch (error) {
      return err(error as Error);
    }
  }

  async findRecentCardCollectedActivity(
    actorId: CuratorId,
    cardId: CardId,
    withinMinutes: number,
  ): Promise<Result<FeedActivity | null>> {
    try {
      const cutoffTime = new Date(Date.now() - withinMinutes * 60 * 1000);

      const result = await this.db
        .select()
        .from(feedActivities)
        .where(
          and(
            eq(feedActivities.actorId, actorId.value),
            eq(feedActivities.cardId, cardId.getStringValue()),
            eq(feedActivities.type, ActivityTypeEnum.CARD_COLLECTED),
            gte(feedActivities.createdAt, cutoffTime),
          ),
        )
        .orderBy(desc(feedActivities.createdAt))
        .limit(1);

      if (result.length === 0) {
        return ok(null);
      }

      const activityData = result[0]!;
      const dto: FeedActivityDTO = {
        id: activityData.id,
        actorId: activityData.actorId,
        cardId: activityData.cardId || undefined,
        type: activityData.type,
        metadata: activityData.metadata as any,
        urlType: activityData.urlType || undefined,
        createdAt: activityData.createdAt,
      };

      const domainResult = FeedActivityMapper.toDomain(dto);
      if (domainResult.isErr()) {
        return err(domainResult.error);
      }

      return ok(domainResult.value);
    } catch (error) {
      return err(error as Error);
    }
  }

  async findRecentUserAnnotatedUrlActivity(
    actorId: CuratorId,
    url: string,
    withinMinutes: number,
  ): Promise<Result<FeedActivity | null>> {
    try {
      const cutoffTime = new Date(Date.now() - withinMinutes * 60 * 1000);

      const result = await this.db
        .select()
        .from(feedActivities)
        .where(
          and(
            eq(feedActivities.actorId, actorId.value),
            eq(feedActivities.type, ActivityTypeEnum.USER_ANNOTATED_URL),
            sql`${feedActivities.metadata}->>'url' = ${url}`,
            gte(feedActivities.createdAt, cutoffTime),
          ),
        )
        .orderBy(desc(feedActivities.createdAt))
        .limit(1);

      if (result.length === 0) {
        return ok(null);
      }

      const activityData = result[0]!;
      const dto: FeedActivityDTO = {
        id: activityData.id,
        actorId: activityData.actorId,
        cardId: activityData.cardId || undefined,
        connectionId: activityData.connectionId || undefined,
        type: activityData.type,
        metadata: activityData.metadata as any,
        urlType: activityData.urlType || undefined,
        source: activityData.source || undefined,
        createdAt: activityData.createdAt,
      };

      const domainResult = FeedActivityMapper.toDomain(dto);
      if (domainResult.isErr()) {
        return err(domainResult.error);
      }

      return ok(domainResult.value);
    } catch (error) {
      return err(error as Error);
    }
  }

  async updateActivity(activity: FeedActivity): Promise<Result<void>> {
    try {
      const dto = FeedActivityMapper.toPersistence(activity);

      await this.db
        .update(feedActivities)
        .set({
          metadata: dto.metadata,
          urlType: dto.urlType,
        })
        .where(eq(feedActivities.id, dto.id));

      return ok(undefined);
    } catch (error) {
      return err(error as Error);
    }
  }

  async updateUrlTypeByCardId(
    cardId: string,
    urlType: UrlType,
  ): Promise<Result<void>> {
    try {
      await this.db
        .update(feedActivities)
        .set({ urlType })
        .where(
          and(
            eq(feedActivities.cardId, cardId),
            eq(feedActivities.type, ActivityTypeEnum.CARD_COLLECTED),
          ),
        );

      return ok(undefined);
    } catch (error) {
      return err(error as Error);
    }
  }

  async fanOutActivityToFollowers(
    activityId: ActivityId,
    followerIds: string[],
    createdAt: Date,
  ): Promise<Result<void>> {
    try {
      if (followerIds.length === 0) {
        return ok(undefined);
      }

      const values = followerIds.map((userId) => ({
        userId: userId,
        activityId: activityId.getStringValue(),
        createdAt: createdAt,
      }));

      await this.db
        .insert(followingFeedItems)
        .values(values)
        .onConflictDoNothing();

      return ok(undefined);
    } catch (error) {
      return err(error as Error);
    }
  }

  async getFollowingFeed(
    userId: string,
    options: FeedQueryOptions,
  ): Promise<Result<PaginatedFeedResult>> {
    try {
      const { page, limit, beforeActivityId } = options;
      const offset = (page - 1) * limit;

      // Build where conditions
      const whereConditions = [eq(followingFeedItems.userId, userId)];

      if (options.activityTypes && options.activityTypes.length > 0) {
        if (options.activityTypes.length === 1) {
          whereConditions.push(
            eq(feedActivities.type, options.activityTypes[0]!),
          );
        } else {
          whereConditions.push(
            inArray(feedActivities.type, options.activityTypes),
          );
        }
      }

      if (options.urlType) {
        whereConditions.push(eq(feedActivities.urlType, options.urlType));
      }

      if (options.source) {
        if (options.source === ActivitySource.SEMBLE) {
          whereConditions.push(sql`${feedActivities.source} IS NULL`);
        } else {
          whereConditions.push(eq(feedActivities.source, options.source));
        }
      }

      // Filter out known bots by default (unless explicitly included)
      if (!options.includeKnownBots && KNOWN_BOT_DIDS.length > 0) {
        whereConditions.push(
          notInArray(feedActivities.actorId, KNOWN_BOT_DIDS),
        );
      }

      // Tag filter (tagged collections membership) if provided
      const tagFilter = await this.buildTagFilter(
        options.tags,
        options.tagMatch,
      );
      if (tagFilter) {
        whereConditions.push(tagFilter);
      }

      // Cursor-based pagination
      if (beforeActivityId) {
        const beforeActivity = await this.db
          .select({ createdAt: followingFeedItems.createdAt })
          .from(followingFeedItems)
          .where(
            and(
              eq(followingFeedItems.userId, userId),
              eq(
                followingFeedItems.activityId,
                beforeActivityId.getStringValue(),
              ),
            ),
          )
          .limit(1);

        if (beforeActivity.length > 0) {
          whereConditions.push(
            lt(followingFeedItems.createdAt, beforeActivity[0]!.createdAt),
          );
        }
      }

      // Main query with JOIN
      // Fetch limit + 1 rows to determine hasMore without an expensive COUNT(*)
      let activitiesResult = await this.db
        .select({
          id: feedActivities.id,
          actorId: feedActivities.actorId,
          cardId: feedActivities.cardId,
          connectionId: feedActivities.connectionId,
          type: feedActivities.type,
          metadata: feedActivities.metadata,
          urlType: feedActivities.urlType,
          source: feedActivities.source,
          createdAt: followingFeedItems.createdAt, // Use denormalized timestamp
        })
        .from(followingFeedItems)
        .innerJoin(
          feedActivities,
          eq(feedActivities.id, followingFeedItems.activityId),
        )
        .where(and(...whereConditions))
        .orderBy(
          desc(followingFeedItems.createdAt),
          desc(followingFeedItems.activityId),
        )
        .limit(limit + 1)
        .offset(offset);

      // Determine if there are more activities from the extra row
      const hasMore = activitiesResult.length > limit;
      if (hasMore) {
        activitiesResult = activitiesResult.slice(0, limit);
      }

      // Map to domain objects
      const activities: FeedActivity[] = [];
      for (const activityData of activitiesResult) {
        const dto: FeedActivityDTO = {
          id: activityData.id,
          actorId: activityData.actorId,
          cardId: activityData.cardId || undefined,
          connectionId: activityData.connectionId || undefined,
          type: activityData.type,
          metadata: activityData.metadata as any,
          urlType: activityData.urlType || undefined,
          source: activityData.source || undefined,
          createdAt: activityData.createdAt,
        };

        const domainResult = FeedActivityMapper.toDomain(dto);
        if (domainResult.isErr()) {
          return err(domainResult.error);
        }

        activities.push(domainResult.value);
      }

      const nextCursor =
        hasMore && activities.length > 0
          ? activities[activities.length - 1]!.activityId
          : undefined;

      return ok({
        activities,
        hasMore,
        nextCursor,
      });
    } catch (error) {
      return err(error as Error);
    }
  }
}
