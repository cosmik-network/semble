import {
  PostgreSqlContainer,
  StartedPostgreSqlContainer,
} from '@testcontainers/postgresql';
import postgres from 'postgres';
import { drizzle, PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { DrizzleFeedRepository } from '../../infrastructure/repositories/DrizzleFeedRepository';
import { FeedActivity } from '../../domain/FeedActivity';
import { ActivityTypeEnum } from '../../domain/value-objects/ActivityType';
import { CuratorId } from '../../../cards/domain/value-objects/CuratorId';
import { CardId } from '../../../cards/domain/value-objects/CardId';
import { CollectionId } from '../../../cards/domain/value-objects/CollectionId';
import { ConnectionId } from '../../../cards/domain/value-objects/ConnectionId';
import { UniqueEntityID } from '../../../../shared/domain/UniqueEntityID';
import { feedActivities } from '../../infrastructure/repositories/schema/feedActivity.sql';
import { cards } from '../../../cards/infrastructure/repositories/schema/card.sql';
import { collections } from '../../../cards/infrastructure/repositories/schema/collection.sql';
import { connections } from '../../../cards/infrastructure/repositories/schema/connection.sql';
import { createTestSchema } from '../../../cards/tests/test-utils/createTestSchema';
import { CardCollectedMetadata } from '../../domain/FeedActivity';
import { randomUUID } from 'node:crypto';

describe('DrizzleFeedRepository', () => {
  let container: StartedPostgreSqlContainer;
  let db: PostgresJsDatabase;
  let feedRepository: DrizzleFeedRepository;

  // Test data
  let curatorId: CuratorId;
  let anotherCuratorId: CuratorId;
  let cardId: CardId;
  let anotherCardId: CardId;
  let collectionId: CollectionId;

  // Setup before all tests
  beforeAll(async () => {
    // Start PostgreSQL container
    container = await new PostgreSqlContainer('postgres:14').start();

    // Create database connection
    const connectionString = container.getConnectionUri();
    process.env.DATABASE_URL = connectionString;
    const client = postgres(connectionString);
    db = drizzle(client);

    // Create repository
    feedRepository = new DrizzleFeedRepository(db);

    // Create schema using helper function
    await createTestSchema(db);

    // Create test data
    curatorId = CuratorId.create('did:plc:testcurator').unwrap();
    anotherCuratorId = CuratorId.create('did:plc:anothercurator').unwrap();
    cardId = CardId.createFromString('card-123').unwrap();
    anotherCardId = CardId.createFromString('card-456').unwrap();
    collectionId = CollectionId.createFromString('collection-123').unwrap();
  }, 60000); // Increase timeout for container startup

  // Cleanup after all tests
  afterAll(async () => {
    // Stop container
    await container.stop();
  });

  // Clear data between tests
  beforeEach(async () => {
    await db.delete(feedActivities);
  });

  it('should add and retrieve a card collected activity', async () => {
    // Create a card collected activity
    const activityResult = FeedActivity.createCardCollected(curatorId, cardId, [
      collectionId,
    ]);

    expect(activityResult.isOk()).toBe(true);
    const activity = activityResult.unwrap();

    // Add the activity
    const addResult = await feedRepository.addActivity(activity);
    expect(addResult.isOk()).toBe(true);

    // Retrieve the activity by ID
    const retrievedResult = await feedRepository.findById(activity.activityId);
    expect(retrievedResult.isOk()).toBe(true);

    const retrievedActivity = retrievedResult.unwrap();
    expect(retrievedActivity).not.toBeNull();
    expect(retrievedActivity?.activityId.getStringValue()).toBe(
      activity.activityId.getStringValue(),
    );
    expect(retrievedActivity?.actorId.value).toBe(curatorId.value);
    expect(retrievedActivity?.cardCollected).toBe(true);
    const metadata = retrievedActivity?.metadata as CardCollectedMetadata;
    expect(metadata.cardId).toBe(cardId.getStringValue());
    expect(metadata.collectionIds).toEqual([collectionId.getStringValue()]);
  });

  it('should add a card collected activity without collections', async () => {
    // Create a card collected activity without collections
    const activityResult = FeedActivity.createCardCollected(curatorId, cardId);

    expect(activityResult.isOk()).toBe(true);
    const activity = activityResult.unwrap();

    // Add the activity
    const addResult = await feedRepository.addActivity(activity);
    expect(addResult.isOk()).toBe(true);

    // Retrieve the activity
    const retrievedResult = await feedRepository.findById(activity.activityId);
    const retrievedActivity = retrievedResult.unwrap();

    const metadata = retrievedActivity?.metadata as CardCollectedMetadata;
    expect(metadata.cardId).toBe(cardId.getStringValue());
    expect(metadata.collectionIds).toBeUndefined();
  });

  it('should retrieve global feed with pagination', async () => {
    // Create multiple activities with different timestamps to ensure proper ordering
    const baseTime = new Date();
    const activity1 = FeedActivity.createCardCollected(
      curatorId,
      cardId,
      [collectionId],
      undefined,
      undefined, // source
      new Date(baseTime.getTime() - 200), // oldest
    ).unwrap();

    const activity2 = FeedActivity.createCardCollected(
      anotherCuratorId,
      anotherCardId,
      undefined,
      undefined,
      undefined, // source
      new Date(baseTime.getTime() - 100), // middle
    ).unwrap();

    const activity3 = FeedActivity.createCardCollected(
      curatorId,
      anotherCardId,
      [collectionId],
      undefined,
      undefined, // source
      new Date(baseTime.getTime()), // newest
    ).unwrap();

    // Add activities (order doesn't matter since timestamps are set)
    await feedRepository.addActivity(activity1);
    await feedRepository.addActivity(activity2);
    await feedRepository.addActivity(activity3);

    // Get first page
    const feedResult = await feedRepository.getGlobalFeed({
      page: 1,
      limit: 2,
    });

    expect(feedResult.isOk()).toBe(true);
    const feed = feedResult.unwrap();

    expect(feed.activities).toHaveLength(2);
    expect(feed.totalCount).toBeUndefined();
    expect(feed.hasMore).toBe(true);
    expect(feed.nextCursor).toBeDefined();

    // Activities should be ordered by creation time (newest first)
    expect(feed.activities[0]?.activityId.getStringValue()).toBe(
      activity3.activityId.getStringValue(),
    );
    expect(feed.activities[1]?.activityId.getStringValue()).toBe(
      activity2.activityId.getStringValue(),
    );

    // Get second page
    const secondPageResult = await feedRepository.getGlobalFeed({
      page: 2,
      limit: 2,
    });

    const secondPage = secondPageResult.unwrap();
    expect(secondPage.activities).toHaveLength(1);
    expect(secondPage.hasMore).toBe(false);
    expect(secondPage.activities[0]?.activityId.getStringValue()).toBe(
      activity1.activityId.getStringValue(),
    );
  });

  it('should support cursor-based pagination', async () => {
    // Create multiple activities with different timestamps
    const baseTime = new Date();
    const activity1 = FeedActivity.createCardCollected(
      curatorId,
      cardId,
      undefined,
      undefined,
      undefined, // source
      new Date(baseTime.getTime() - 200), // oldest
    ).unwrap();

    const activity2 = FeedActivity.createCardCollected(
      anotherCuratorId,
      anotherCardId,
      undefined,
      undefined,
      undefined, // source
      new Date(baseTime.getTime() - 100), // middle
    ).unwrap();

    const activity3 = FeedActivity.createCardCollected(
      curatorId,
      anotherCardId,
      undefined,
      undefined,
      undefined, // source
      new Date(baseTime.getTime()), // newest
    ).unwrap();

    // Add activities (order doesn't matter since timestamps are set)
    await feedRepository.addActivity(activity1);
    await feedRepository.addActivity(activity2);
    await feedRepository.addActivity(activity3);

    // Get activities before activity3 (should return activity2 and activity1)
    const feedResult = await feedRepository.getGlobalFeed({
      page: 1,
      limit: 10,
      beforeActivityId: activity3.activityId,
    });

    expect(feedResult.isOk()).toBe(true);
    const feed = feedResult.unwrap();

    expect(feed.activities).toHaveLength(2);
    expect(feed.activities[0]?.activityId.getStringValue()).toBe(
      activity2.activityId.getStringValue(),
    );
    expect(feed.activities[1]?.activityId.getStringValue()).toBe(
      activity1.activityId.getStringValue(),
    );
  });

  it('should return null when activity is not found', async () => {
    const nonExistentId = CardId.createFromString('non-existent').unwrap();
    const activityId = FeedActivity.createCardCollected(
      curatorId,
      nonExistentId,
    ).unwrap().activityId;

    const result = await feedRepository.findById(activityId);
    expect(result.isOk()).toBe(true);
    expect(result.unwrap()).toBeNull();
  });

  it('should return empty feed when no activities exist', async () => {
    const feedResult = await feedRepository.getGlobalFeed({
      page: 1,
      limit: 10,
    });

    expect(feedResult.isOk()).toBe(true);
    const feed = feedResult.unwrap();

    expect(feed.activities).toHaveLength(0);
    expect(feed.totalCount).toBeUndefined();
    expect(feed.hasMore).toBe(false);
    expect(feed.nextCursor).toBeUndefined();
  });

  it('should handle activities from different actors', async () => {
    // Create activities from different actors
    const activity1 = FeedActivity.createCardCollected(
      curatorId,
      cardId,
    ).unwrap();

    const activity2 = FeedActivity.createCardCollected(
      anotherCuratorId,
      anotherCardId,
    ).unwrap();

    await feedRepository.addActivity(activity1);
    await feedRepository.addActivity(activity2);

    // Get all activities
    const feedResult = await feedRepository.getGlobalFeed({
      page: 1,
      limit: 10,
    });

    const feed = feedResult.unwrap();
    expect(feed.activities).toHaveLength(2);

    const actorIds = feed.activities.map((a) => a.actorId.value);
    expect(actorIds).toContain(curatorId.value);
    expect(actorIds).toContain(anotherCuratorId.value);
  });

  it('should preserve activity metadata correctly', async () => {
    const multipleCollections = [
      collectionId,
      CollectionId.createFromString('collection-456').unwrap(),
    ];

    const activity = FeedActivity.createCardCollected(
      curatorId,
      cardId,
      multipleCollections,
    ).unwrap();

    await feedRepository.addActivity(activity);

    const retrievedResult = await feedRepository.findById(activity.activityId);
    const retrievedActivity = retrievedResult.unwrap();

    const metadata = retrievedActivity?.metadata as CardCollectedMetadata;
    expect(metadata.cardId).toBe(cardId.getStringValue());
    expect(metadata.collectionIds).toEqual([
      collectionId.getStringValue(),
      'collection-456',
    ]);
  });

  describe('activity type filtering', () => {
    it('should filter by single activity type', async () => {
      // Add a CARD_COLLECTED activity
      const cardActivity = FeedActivity.createCardCollected(curatorId, cardId, [
        collectionId,
      ]).unwrap();
      await feedRepository.addActivity(cardActivity);

      // Add a CONNECTION_CREATED activity
      const connectionId = ConnectionId.create(new UniqueEntityID()).unwrap();
      const connectionActivity = FeedActivity.createConnectionCreated(
        curatorId,
        connectionId,
      ).unwrap();
      await feedRepository.addActivity(connectionActivity);

      // Filter to only CARD_COLLECTED
      const cardOnlyResult = await feedRepository.getGlobalFeed({
        page: 1,
        limit: 10,
        activityTypes: [ActivityTypeEnum.CARD_COLLECTED],
      });

      const cardOnlyFeed = cardOnlyResult.unwrap();
      expect(cardOnlyFeed.activities).toHaveLength(1);
      expect(cardOnlyFeed.activities[0]!.cardCollected).toBe(true);
      expect(cardOnlyFeed.activities[0]!.connectionCreated).toBe(false);

      // Filter to only CONNECTION_CREATED
      const connectionOnlyResult = await feedRepository.getGlobalFeed({
        page: 1,
        limit: 10,
        activityTypes: [ActivityTypeEnum.CONNECTION_CREATED],
      });

      const connectionOnlyFeed = connectionOnlyResult.unwrap();
      expect(connectionOnlyFeed.activities).toHaveLength(1);
      expect(connectionOnlyFeed.activities[0]!.cardCollected).toBe(false);
      expect(connectionOnlyFeed.activities[0]!.connectionCreated).toBe(true);
    });

    it('should filter by multiple activity types', async () => {
      // Add a CARD_COLLECTED activity
      const cardActivity = FeedActivity.createCardCollected(curatorId, cardId, [
        collectionId,
      ]).unwrap();
      await feedRepository.addActivity(cardActivity);

      // Add a CONNECTION_CREATED activity
      const connectionId = ConnectionId.create(new UniqueEntityID()).unwrap();
      const connectionActivity = FeedActivity.createConnectionCreated(
        curatorId,
        connectionId,
      ).unwrap();
      await feedRepository.addActivity(connectionActivity);

      // Filter to both types
      const bothTypesResult = await feedRepository.getGlobalFeed({
        page: 1,
        limit: 10,
        activityTypes: [
          ActivityTypeEnum.CARD_COLLECTED,
          ActivityTypeEnum.CONNECTION_CREATED,
        ],
      });

      const bothTypesFeed = bothTypesResult.unwrap();
      expect(bothTypesFeed.activities).toHaveLength(2);
    });

    it('should return all types when no filter specified', async () => {
      // Add a CARD_COLLECTED activity
      const cardActivity = FeedActivity.createCardCollected(curatorId, cardId, [
        collectionId,
      ]).unwrap();
      await feedRepository.addActivity(cardActivity);

      // Add a CONNECTION_CREATED activity
      const connectionId = ConnectionId.create(new UniqueEntityID()).unwrap();
      const connectionActivity = FeedActivity.createConnectionCreated(
        curatorId,
        connectionId,
      ).unwrap();
      await feedRepository.addActivity(connectionActivity);

      // No filter - should return both
      const allTypesResult = await feedRepository.getGlobalFeed({
        page: 1,
        limit: 10,
      });

      const allTypesFeed = allTypesResult.unwrap();
      expect(allTypesFeed.activities).toHaveLength(2);
    });

    it('should work correctly with pagination when filtering by type', async () => {
      // Add 5 CARD_COLLECTED activities
      for (let i = 0; i < 5; i++) {
        const activity = FeedActivity.createCardCollected(
          curatorId,
          CardId.create(new UniqueEntityID()).unwrap(),
          [collectionId],
        ).unwrap();
        await feedRepository.addActivity(activity);
        await new Promise((resolve) => setTimeout(resolve, 10)); // Ensure different timestamps
      }

      // Add 3 CONNECTION_CREATED activities
      for (let i = 0; i < 3; i++) {
        const connectionId = ConnectionId.create(new UniqueEntityID()).unwrap();
        const activity = FeedActivity.createConnectionCreated(
          curatorId,
          connectionId,
        ).unwrap();
        await feedRepository.addActivity(activity);
        await new Promise((resolve) => setTimeout(resolve, 10));
      }

      // Get first page of CARD_COLLECTED only (limit 2)
      const page1Result = await feedRepository.getGlobalFeed({
        page: 1,
        limit: 2,
        activityTypes: [ActivityTypeEnum.CARD_COLLECTED],
      });

      const page1Feed = page1Result.unwrap();
      expect(page1Feed.activities).toHaveLength(2);
      expect(page1Feed.totalCount).toBeUndefined();
      expect(page1Feed.hasMore).toBe(true);
      expect(page1Feed.activities.every((a) => a.cardCollected)).toBe(true);

      // Get second page
      const page2Result = await feedRepository.getGlobalFeed({
        page: 2,
        limit: 2,
        activityTypes: [ActivityTypeEnum.CARD_COLLECTED],
      });

      const page2Feed = page2Result.unwrap();
      expect(page2Feed.activities).toHaveLength(2);
      expect(page2Feed.hasMore).toBe(true);
    });
  });

  describe('deduplication and merging', () => {
    it('should find recent card collected activity within time window', async () => {
      const baseTime = new Date();

      // Create an activity 1 minute ago
      const recentActivity = FeedActivity.createCardCollected(
        curatorId,
        cardId,
        [collectionId],
        undefined,
        undefined, // source
        new Date(baseTime.getTime() - 60 * 1000), // 1 minute ago
      ).unwrap();

      await feedRepository.addActivity(recentActivity);

      // Should find the activity within 2 minutes
      const foundResult = await feedRepository.findRecentCardCollectedActivity(
        curatorId,
        cardId,
        2, // within 2 minutes
      );

      expect(foundResult.isOk()).toBe(true);
      const foundActivity = foundResult.unwrap();
      expect(foundActivity).not.toBeNull();
      expect(foundActivity?.activityId.getStringValue()).toBe(
        recentActivity.activityId.getStringValue(),
      );
    });

    it('should not find activity outside time window', async () => {
      const baseTime = new Date();

      // Create an activity 3 minutes ago
      const oldActivity = FeedActivity.createCardCollected(
        curatorId,
        cardId,
        [collectionId],
        undefined,
        undefined, // source
        new Date(baseTime.getTime() - 3 * 60 * 1000), // 3 minutes ago
      ).unwrap();

      await feedRepository.addActivity(oldActivity);

      // Should not find the activity within 2 minutes
      const foundResult = await feedRepository.findRecentCardCollectedActivity(
        curatorId,
        cardId,
        2, // within 2 minutes
      );

      expect(foundResult.isOk()).toBe(true);
      expect(foundResult.unwrap()).toBeNull();
    });

    it('should not find activity for different actor', async () => {
      const baseTime = new Date();

      // Create an activity for different actor
      const activity = FeedActivity.createCardCollected(
        anotherCuratorId, // different actor
        cardId,
        [collectionId],
        undefined,
        undefined, // source
        new Date(baseTime.getTime() - 60 * 1000), // 1 minute ago
      ).unwrap();

      await feedRepository.addActivity(activity);

      // Should not find the activity for different actor
      const foundResult = await feedRepository.findRecentCardCollectedActivity(
        curatorId, // searching for different actor
        cardId,
        2,
      );

      expect(foundResult.isOk()).toBe(true);
      expect(foundResult.unwrap()).toBeNull();
    });

    it('should not find activity for different card', async () => {
      const baseTime = new Date();

      // Create an activity for different card
      const activity = FeedActivity.createCardCollected(
        curatorId,
        anotherCardId, // different card
        [collectionId],
        undefined,
        undefined, // source
        new Date(baseTime.getTime() - 60 * 1000), // 1 minute ago
      ).unwrap();

      await feedRepository.addActivity(activity);

      // Should not find the activity for different card
      const foundResult = await feedRepository.findRecentCardCollectedActivity(
        curatorId,
        cardId, // searching for different card
        2,
      );

      expect(foundResult.isOk()).toBe(true);
      expect(foundResult.unwrap()).toBeNull();
    });

    it('should update activity metadata correctly', async () => {
      const originalCollections = [collectionId];
      const activity = FeedActivity.createCardCollected(
        curatorId,
        cardId,
        originalCollections,
      ).unwrap();

      await feedRepository.addActivity(activity);

      // Merge new collections
      const newCollection =
        CollectionId.createFromString('new-collection').unwrap();
      activity.mergeCollections([newCollection]);

      // Update the activity
      const updateResult = await feedRepository.updateActivity(activity);
      expect(updateResult.isOk()).toBe(true);

      // Retrieve and verify the updated activity
      const retrievedResult = await feedRepository.findById(
        activity.activityId,
      );
      const retrievedActivity = retrievedResult.unwrap();

      const metadata = retrievedActivity?.metadata as CardCollectedMetadata;
      expect(metadata.collectionIds).toEqual([
        collectionId.getStringValue(),
        newCollection.getStringValue(),
      ]);
    });

    it('should handle merging duplicate collections correctly', async () => {
      const originalCollections = [collectionId];
      const activity = FeedActivity.createCardCollected(
        curatorId,
        cardId,
        originalCollections,
      ).unwrap();

      await feedRepository.addActivity(activity);

      // Try to merge the same collection again
      activity.mergeCollections([collectionId]); // duplicate

      // Update the activity
      await feedRepository.updateActivity(activity);

      // Retrieve and verify no duplicates
      const retrievedResult = await feedRepository.findById(
        activity.activityId,
      );
      const retrievedActivity = retrievedResult.unwrap();

      const metadata = retrievedActivity?.metadata as CardCollectedMetadata;
      expect(metadata.collectionIds).toEqual([collectionId.getStringValue()]);
      expect(metadata.collectionIds).toHaveLength(1);
    });

    it('should find most recent activity when multiple exist', async () => {
      const baseTime = new Date();

      // Create older activity (2 minutes ago)
      const olderActivity = FeedActivity.createCardCollected(
        curatorId,
        cardId,
        [collectionId],
        undefined,
        undefined, // source
        new Date(baseTime.getTime() - 2 * 60 * 1000),
      ).unwrap();

      // Create newer activity (1 minute ago)
      const newerActivity = FeedActivity.createCardCollected(
        curatorId,
        cardId,
        [CollectionId.createFromString('another-collection').unwrap()],
        undefined,
        undefined, // source
        new Date(baseTime.getTime() - 60 * 1000),
      ).unwrap();

      await feedRepository.addActivity(olderActivity);
      await feedRepository.addActivity(newerActivity);

      // Should find the newer activity
      const foundResult = await feedRepository.findRecentCardCollectedActivity(
        curatorId,
        cardId,
        3, // within 3 minutes
      );

      expect(foundResult.isOk()).toBe(true);
      const foundActivity = foundResult.unwrap();
      expect(foundActivity?.activityId.getStringValue()).toBe(
        newerActivity.activityId.getStringValue(),
      );
    });
  });

  describe('getGemsFeed', () => {
    let collection1: CollectionId;
    let collection2: CollectionId;
    let collection3: CollectionId;

    beforeEach(async () => {
      collection1 = CollectionId.createFromString('gems-collection-1').unwrap();
      collection2 = CollectionId.createFromString('gems-collection-2').unwrap();
      collection3 = CollectionId.createFromString('gems-collection-3').unwrap();
    });

    it('should return activities that match any of the provided collection IDs', async () => {
      const baseTime = new Date();

      // Activity with collection1
      const activity1 = FeedActivity.createCardCollected(
        curatorId,
        cardId,
        [collection1],
        undefined,
        undefined, // source
        new Date(baseTime.getTime() - 300),
      ).unwrap();

      // Activity with collection2
      const activity2 = FeedActivity.createCardCollected(
        anotherCuratorId,
        anotherCardId,
        [collection2],
        undefined,
        undefined, // source
        new Date(baseTime.getTime() - 200),
      ).unwrap();

      // Activity with both collection1 and collection3
      const activity3 = FeedActivity.createCardCollected(
        curatorId,
        anotherCardId,
        [collection1, collection3],
        undefined,
        undefined, // source
        new Date(baseTime.getTime() - 100),
      ).unwrap();

      // Activity with no collections
      const activity4 = FeedActivity.createCardCollected(
        anotherCuratorId,
        cardId,
        undefined,
        undefined,
        undefined, // source
        new Date(baseTime.getTime()),
      ).unwrap();

      await feedRepository.addActivity(activity1);
      await feedRepository.addActivity(activity2);
      await feedRepository.addActivity(activity3);
      await feedRepository.addActivity(activity4);

      // Query for activities in collection1 or collection2
      const gemsResult = await feedRepository.getGemsFeed(
        [collection1, collection2],
        { page: 1, limit: 10 },
      );

      expect(gemsResult.isOk()).toBe(true);
      const gemsFeed = gemsResult.unwrap();

      expect(gemsFeed.activities).toHaveLength(3);
      expect(gemsFeed.totalCount).toBe(3);

      // Should be ordered by creation time (newest first)
      const activityIds = gemsFeed.activities.map((a) =>
        a.activityId.getStringValue(),
      );
      expect(activityIds).toEqual([
        activity3.activityId.getStringValue(),
        activity2.activityId.getStringValue(),
        activity1.activityId.getStringValue(),
      ]);

      // Activity4 should not be included (no collections)
      expect(activityIds).not.toContain(activity4.activityId.getStringValue());
    });

    it('should return empty feed when no activities match the collection IDs', async () => {
      // Create activities with different collections
      const activity1 = FeedActivity.createCardCollected(curatorId, cardId, [
        collection1,
      ]).unwrap();

      const activity2 = FeedActivity.createCardCollected(
        anotherCuratorId,
        anotherCardId,
        undefined, // no collections
      ).unwrap();

      await feedRepository.addActivity(activity1);
      await feedRepository.addActivity(activity2);

      // Query for activities in collection2 (which doesn't exist in our data)
      const gemsResult = await feedRepository.getGemsFeed([collection2], {
        page: 1,
        limit: 10,
      });

      expect(gemsResult.isOk()).toBe(true);
      const gemsFeed = gemsResult.unwrap();

      expect(gemsFeed.activities).toHaveLength(0);
      expect(gemsFeed.totalCount).toBe(0);
      expect(gemsFeed.hasMore).toBe(false);
      expect(gemsFeed.nextCursor).toBeUndefined();
    });

    it('should support pagination for gems feed', async () => {
      const baseTime = new Date();

      // Create multiple activities with collection1
      const activities = [];
      for (let i = 0; i < 5; i++) {
        const activity = FeedActivity.createCardCollected(
          curatorId,
          CardId.createFromString(`card-${i}`).unwrap(),
          [collection1],
          undefined,
          undefined, // source
          new Date(baseTime.getTime() - i * 100),
        ).unwrap();
        activities.push(activity);
        await feedRepository.addActivity(activity);
      }

      // Get first page (2 items)
      const firstPageResult = await feedRepository.getGemsFeed([collection1], {
        page: 1,
        limit: 2,
      });

      expect(firstPageResult.isOk()).toBe(true);
      const firstPage = firstPageResult.unwrap();

      expect(firstPage.activities).toHaveLength(2);
      expect(firstPage.totalCount).toBe(5);
      expect(firstPage.hasMore).toBe(true);
      expect(firstPage.nextCursor).toBeDefined();

      // Get second page
      const secondPageResult = await feedRepository.getGemsFeed([collection1], {
        page: 2,
        limit: 2,
      });

      const secondPage = secondPageResult.unwrap();
      expect(secondPage.activities).toHaveLength(2);
      expect(secondPage.hasMore).toBe(true);

      // Get third page (last item)
      const thirdPageResult = await feedRepository.getGemsFeed([collection1], {
        page: 3,
        limit: 2,
      });

      const thirdPage = thirdPageResult.unwrap();
      expect(thirdPage.activities).toHaveLength(1);
      expect(thirdPage.hasMore).toBe(false);
      expect(thirdPage.nextCursor).toBeUndefined();
    });

    it('should support cursor-based pagination for gems feed', async () => {
      const baseTime = new Date();

      // Create activities with collection1
      const activity1 = FeedActivity.createCardCollected(
        curatorId,
        cardId,
        [collection1],
        undefined,
        undefined, // source
        new Date(baseTime.getTime() - 300), // oldest
      ).unwrap();

      const activity2 = FeedActivity.createCardCollected(
        anotherCuratorId,
        anotherCardId,
        [collection1],
        undefined,
        undefined, // source
        new Date(baseTime.getTime() - 200), // middle
      ).unwrap();

      const activity3 = FeedActivity.createCardCollected(
        curatorId,
        CardId.createFromString('card-999').unwrap(),
        [collection1],
        undefined,
        undefined, // source
        new Date(baseTime.getTime() - 100), // newest
      ).unwrap();

      await feedRepository.addActivity(activity1);
      await feedRepository.addActivity(activity2);
      await feedRepository.addActivity(activity3);

      // Get activities before activity3 (should return activity2 and activity1)
      const gemsResult = await feedRepository.getGemsFeed([collection1], {
        page: 1,
        limit: 10,
        beforeActivityId: activity3.activityId,
      });

      expect(gemsResult.isOk()).toBe(true);
      const gemsFeed = gemsResult.unwrap();

      expect(gemsFeed.activities).toHaveLength(2);
      expect(gemsFeed.activities[0]?.activityId.getStringValue()).toBe(
        activity2.activityId.getStringValue(),
      );
      expect(gemsFeed.activities[1]?.activityId.getStringValue()).toBe(
        activity1.activityId.getStringValue(),
      );
    });

    it('should handle activities with multiple collections correctly', async () => {
      // Activity with multiple collections including collection1
      const activity1 = FeedActivity.createCardCollected(curatorId, cardId, [
        collection1,
        collection2,
        collection3,
      ]).unwrap();

      // Activity with only collection2
      const activity2 = FeedActivity.createCardCollected(
        anotherCuratorId,
        anotherCardId,
        [collection2],
      ).unwrap();

      // Activity with collection3 only
      const activity3 = FeedActivity.createCardCollected(
        curatorId,
        CardId.createFromString('card-999').unwrap(),
        [collection3],
      ).unwrap();

      await feedRepository.addActivity(activity1);
      await feedRepository.addActivity(activity2);
      await feedRepository.addActivity(activity3);

      // Query for collection1 - should only return activity1
      const collection1Result = await feedRepository.getGemsFeed(
        [collection1],
        { page: 1, limit: 10 },
      );

      const collection1Feed = collection1Result.unwrap();
      expect(collection1Feed.activities).toHaveLength(1);
      expect(collection1Feed.activities[0]?.activityId.getStringValue()).toBe(
        activity1.activityId.getStringValue(),
      );

      // Query for collection2 - should return activity1 and activity2
      const collection2Result = await feedRepository.getGemsFeed(
        [collection2],
        { page: 1, limit: 10 },
      );

      const collection2Feed = collection2Result.unwrap();
      expect(collection2Feed.activities).toHaveLength(2);
      const activity2Ids = collection2Feed.activities.map((a) =>
        a.activityId.getStringValue(),
      );
      expect(activity2Ids).toContain(activity1.activityId.getStringValue());
      expect(activity2Ids).toContain(activity2.activityId.getStringValue());
    });

    it('should return empty feed when querying with empty collection IDs array', async () => {
      // Create some activities
      const activity = FeedActivity.createCardCollected(curatorId, cardId, [
        collection1,
      ]).unwrap();

      await feedRepository.addActivity(activity);

      // Query with empty collection IDs array
      const gemsResult = await feedRepository.getGemsFeed([], {
        page: 1,
        limit: 10,
      });

      expect(gemsResult.isOk()).toBe(true);
      const gemsFeed = gemsResult.unwrap();

      expect(gemsFeed.activities).toHaveLength(0);
      expect(gemsFeed.totalCount).toBe(0);
      expect(gemsFeed.hasMore).toBe(false);
    });
  });

  describe('tag filtering', () => {
    const ACTOR = 'did:plc:testcurator';
    const OTHER = 'did:plc:someoneelse';

    const insertCard = async (opts: {
      type: string;
      content: Record<string, unknown>;
      authorId?: string;
      parentCardId?: string;
    }) => {
      const id = randomUUID();
      await db
        .insert(cards)
        .values({
          id,
          authorId: opts.authorId ?? ACTOR,
          type: opts.type,
          contentData: opts.content,
          parentCardId: opts.parentCardId ?? null,
        })
        .onConflictDoNothing();
      return id;
    };

    const insertCollection = async (description: string | null) => {
      const id = randomUUID();
      await db
        .insert(collections)
        .values({
          id,
          authorId: ACTOR,
          name: `coll-${id.slice(0, 8)}`,
          description,
          accessType: 'OPEN',
        })
        .onConflictDoNothing();
      return id;
    };

    const insertConnection = async (note: string | null) => {
      const id = randomUUID();
      await db
        .insert(connections)
        .values({
          id,
          curatorId: ACTOR,
          sourceType: 'URL',
          sourceValue: 'https://example.com/a',
          targetType: 'URL',
          targetValue: 'https://example.com/b',
          note,
        })
        .onConflictDoNothing();
      return id;
    };

    const getGlobalFeedWithTags = async (
      tags: string[],
      tagMatch?: 'ANY' | 'ALL',
    ) =>
      (
        await feedRepository.getGlobalFeed({
          page: 1,
          limit: 10,
          tags,
          tagMatch,
        })
      ).unwrap();

    it('should match a tag in the actor note on the collected URL card', async () => {
      const urlCardId = await insertCard({
        type: 'URL',
        content: { url: 'https://example.com' },
      });
      await insertCard({
        type: 'NOTE',
        content: { text: 'loved this #bestof2026 read' },
        parentCardId: urlCardId,
      });

      const activity = FeedActivity.createCardCollected(
        curatorId,
        CardId.createFromString(urlCardId).unwrap(),
      ).unwrap();
      await feedRepository.addActivity(activity);

      const feed = await getGlobalFeedWithTags(['bestof2026']);
      expect(feed.activities).toHaveLength(1);

      const miss = await getGlobalFeedWithTags(['othertag']);
      expect(miss.activities).toHaveLength(0);
    });

    it('should not match a note authored by someone else', async () => {
      const urlCardId = await insertCard({
        type: 'URL',
        content: { url: 'https://example.com' },
      });
      await insertCard({
        type: 'NOTE',
        content: { text: 'not the actor #bestof2026' },
        authorId: OTHER,
        parentCardId: urlCardId,
      });

      const activity = FeedActivity.createCardCollected(
        curatorId,
        CardId.createFromString(urlCardId).unwrap(),
      ).unwrap();
      await feedRepository.addActivity(activity);

      const feed = await getGlobalFeedWithTags(['bestof2026']);
      expect(feed.activities).toHaveLength(0);
    });

    it('should match a tag in the collected annotation card note', async () => {
      const annotationId = await insertCard({
        type: 'ANNOTATION',
        content: { note: 'key claim here #bestof2026' },
      });

      const activity = FeedActivity.createCardCollected(
        curatorId,
        CardId.createFromString(annotationId).unwrap(),
      ).unwrap();
      await feedRepository.addActivity(activity);

      const feed = await getGlobalFeedWithTags(['bestof2026']);
      expect(feed.activities).toHaveLength(1);
    });

    it('should match a tag in a collection description only from this activity', async () => {
      const urlCardId = await insertCard({
        type: 'URL',
        content: { url: 'https://example.com' },
      });
      const taggedCollectionId = await insertCollection(
        'the year in links #bestof2026',
      );
      const untaggedCollectionId = await insertCollection('just links');
      // Tagged, but not part of any activity
      await insertCollection('orphan #bestof2026');

      const taggedActivity = FeedActivity.createCardCollected(
        curatorId,
        CardId.createFromString(urlCardId).unwrap(),
        [CollectionId.createFromString(taggedCollectionId).unwrap()],
      ).unwrap();
      await feedRepository.addActivity(taggedActivity);

      const untaggedActivity = FeedActivity.createCardCollected(
        curatorId,
        CardId.createFromString(urlCardId).unwrap(),
        [CollectionId.createFromString(untaggedCollectionId).unwrap()],
      ).unwrap();
      await feedRepository.addActivity(untaggedActivity);

      const feed = await getGlobalFeedWithTags(['bestof2026']);
      expect(feed.activities).toHaveLength(1);
      expect(feed.activities[0]!.activityId.getStringValue()).toBe(
        taggedActivity.activityId.getStringValue(),
      );
    });

    it('should match a tag in the connection note', async () => {
      const taggedConnectionId = await insertConnection(
        'these agree #bestof2026',
      );
      const untaggedConnectionId = await insertConnection('these agree');

      await feedRepository.addActivity(
        FeedActivity.createConnectionCreated(
          curatorId,
          ConnectionId.createFromString(taggedConnectionId).unwrap(),
        ).unwrap(),
      );
      await feedRepository.addActivity(
        FeedActivity.createConnectionCreated(
          curatorId,
          ConnectionId.createFromString(untaggedConnectionId).unwrap(),
        ).unwrap(),
      );

      const feed = await getGlobalFeedWithTags(['bestof2026']);
      expect(feed.activities).toHaveLength(1);
      expect(feed.activities[0]!.connectionCreated).toBe(true);
    });

    it('should match a tag in a batched annotation note', async () => {
      const annotationId = await insertCard({
        type: 'ANNOTATION',
        content: { note: 'highlight #bestof2026' },
      });

      const activity = FeedActivity.createUserAnnotatedUrl(
        curatorId,
        'https://example.com',
        [CardId.createFromString(annotationId).unwrap()],
      ).unwrap();
      await feedRepository.addActivity(activity);

      const feed = await getGlobalFeedWithTags(['bestof2026']);
      expect(feed.activities).toHaveLength(1);
    });

    it('should combine multiple tags as ANY by default and ALL when requested', async () => {
      // Activity 1: actor note has #tagA, its collection description has #tagB
      const urlCard1 = await insertCard({
        type: 'URL',
        content: { url: 'https://example.com/1' },
      });
      await insertCard({
        type: 'NOTE',
        content: { text: 'note with #tagA' },
        parentCardId: urlCard1,
      });
      const bothCollectionId = await insertCollection('has #tagB');
      await feedRepository.addActivity(
        FeedActivity.createCardCollected(
          curatorId,
          CardId.createFromString(urlCard1).unwrap(),
          [CollectionId.createFromString(bothCollectionId).unwrap()],
        ).unwrap(),
      );

      // Activity 2: actor note has #tagA only
      const urlCard2 = await insertCard({
        type: 'URL',
        content: { url: 'https://example.com/2' },
      });
      await insertCard({
        type: 'NOTE',
        content: { text: 'note with #tagA' },
        parentCardId: urlCard2,
      });
      await feedRepository.addActivity(
        FeedActivity.createCardCollected(
          curatorId,
          CardId.createFromString(urlCard2).unwrap(),
        ).unwrap(),
      );

      const anyFeed = await getGlobalFeedWithTags(['tagA', 'tagB']);
      expect(anyFeed.activities).toHaveLength(2);

      const allFeed = await getGlobalFeedWithTags(['tagA', 'tagB'], 'ALL');
      expect(allFeed.activities).toHaveLength(1);
    });
  });
});
