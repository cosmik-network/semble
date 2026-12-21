import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { and, desc, eq, inArray, isNotNull, or, sql, SQL } from 'drizzle-orm';
import { sqlTagBoundaryPattern } from '@semble/types';
import {
  ITagQueryRepository,
  RecentTextDTO,
  TaggedCardResultDTO,
  TagQueryOptions,
} from '../../domain/ITagQueryRepository';
import { PaginatedQueryResult } from '../../domain/ICardQueryRepository';
import { ConnectionForUserDTO } from '../../domain/IConnectionQueryRepository';
import { CollectionQueryResultDTO } from '../../domain/ICollectionQueryRepository';
import { ConnectionTypeEnum } from '../../domain/value-objects/ConnectionType';
import { cards } from './schema/card.sql';
import { connections } from './schema/connection.sql';
import { collections } from './schema/collection.sql';
import { publishedRecords } from './schema/publishedRecord.sql';

// NOTE cards keep their note at content_data->>'text'; ANNOTATION cards at
// content_data->>'note' (selectors live in annotation_selectors).
const cardNoteText = sql<string>`CASE WHEN ${cards.type} = 'ANNOTATION' THEN ${cards.contentData}->>'note' ELSE ${cards.contentData}->>'text' END`;

/**
 * Trigram-accelerable ILIKE narrows candidates via the gin_trgm_ops indexes;
 * the word-boundary regex then filters exactly (rejects e.g. #historyfoo for
 * tag "history"). Both run inside one predicate so the planner can use the
 * index for the ILIKE half.
 */
const tagTextMatch = (text: SQL, tag: string): SQL =>
  sql`${text} ILIKE ${`%#${tag}%`} AND ${text} ~* ${sqlTagBoundaryPattern(tag)}`;

/**
 * Page-window pagination without a COUNT twin: fetch limit + 1 rows, slice
 * the page, and derive hasMore from the overflow row. totalCount is a lower
 * bound (exact on the last page) — nothing in the UI displays it, callers
 * only use hasMore.
 */
function pageWindow<T>(rows: T[], offset: number, limit: number) {
  const hasMore = rows.length > limit;
  return {
    pageRows: rows.slice(0, limit),
    hasMore,
    totalCount: offset + Math.min(rows.length, limit) + (hasMore ? 1 : 0),
  };
}

export class DrizzleTagQueryRepository implements ITagQueryRepository {
  constructor(private db: PostgresJsDatabase) {}

  async getRecentTexts(options: {
    userDid?: string;
    limitPerSource: number;
  }): Promise<RecentTextDTO[]> {
    const { userDid, limitPerSource } = options;

    const noteConditions: SQL[] = [inArray(cards.type, ['NOTE', 'ANNOTATION'])];
    const connectionConditions: SQL[] = [isNotNull(connections.note)];
    const collectionConditions: SQL[] = [isNotNull(collections.description)];
    if (userDid) {
      noteConditions.push(eq(cards.authorId, userDid));
      connectionConditions.push(eq(connections.curatorId, userDid));
      collectionConditions.push(eq(collections.authorId, userDid));
    }

    const [notes, connectionNotes, descriptions] = await Promise.all([
      this.db
        .select({ text: cardNoteText, createdAt: cards.createdAt })
        .from(cards)
        .where(and(...noteConditions))
        .orderBy(desc(cards.createdAt))
        .limit(limitPerSource),
      this.db
        .select({ text: connections.note, createdAt: connections.createdAt })
        .from(connections)
        .where(and(...connectionConditions))
        .orderBy(desc(connections.createdAt))
        .limit(limitPerSource),
      this.db
        .select({
          text: collections.description,
          createdAt: collections.createdAt,
        })
        .from(collections)
        .where(and(...collectionConditions))
        .orderBy(desc(collections.createdAt))
        .limit(limitPerSource),
    ]);

    return [...notes, ...connectionNotes, ...descriptions]
      .filter((row): row is { text: string; createdAt: Date } => !!row.text)
      .map((row) => ({ text: row.text, createdAt: row.createdAt }));
  }

  async getTaggedCards(
    tag: string,
    options: TagQueryOptions,
  ): Promise<PaginatedQueryResult<TaggedCardResultDTO>> {
    const { page, limit, userDid } = options;
    const offset = (page - 1) * limit;

    const conditions: SQL[] = [
      inArray(cards.type, ['NOTE', 'ANNOTATION']),
      or(
        and(eq(cards.type, 'NOTE'), isNotNull(cards.parentCardId)),
        eq(cards.type, 'ANNOTATION'),
      )!,
      tagTextMatch(cardNoteText, tag),
    ];
    if (userDid) {
      conditions.push(eq(cards.authorId, userDid));
    }

    // limit + 1, no COUNT twin (2026-12-18 incident: the twin doubled the
    // regex-scan cost of every request)
    const rows = await this.db
      .select({
        kind: cards.type,
        cardId: sql<string>`CASE WHEN ${cards.type} = 'ANNOTATION' THEN ${cards.id} ELSE ${cards.parentCardId} END`,
        noteCreatedAt: cards.createdAt,
      })
      .from(cards)
      .where(and(...conditions))
      .orderBy(desc(cards.createdAt))
      .limit(limit + 1)
      .offset(offset);

    const { pageRows, hasMore, totalCount } = pageWindow(rows, offset, limit);

    return {
      items: pageRows.map((row) => ({
        kind: row.kind === 'ANNOTATION' ? 'annotation' : 'note',
        cardId: row.cardId,
        noteCreatedAt: row.noteCreatedAt,
      })),
      totalCount,
      hasMore,
    };
  }

  async getTaggedConnections(
    tag: string,
    options: TagQueryOptions,
  ): Promise<PaginatedQueryResult<ConnectionForUserDTO>> {
    const { page, limit, userDid } = options;
    const offset = (page - 1) * limit;

    const conditions: SQL[] = [
      // Only URL-to-URL connections are renderable today (matches
      // ConnectionQueryService.getConnectionsForUser)
      eq(connections.sourceType, 'URL'),
      eq(connections.targetType, 'URL'),
      tagTextMatch(sql<string>`${connections.note}`, tag),
    ];
    if (userDid) {
      conditions.push(eq(connections.curatorId, userDid));
    }

    // limit + 1, no COUNT twin (2026-12-18 incident)
    const rows = await this.db
      .select({
        id: connections.id,
        curatorId: connections.curatorId,
        sourceValue: connections.sourceValue,
        sourceUrlMetadata: connections.sourceUrlMetadata,
        targetValue: connections.targetValue,
        targetUrlMetadata: connections.targetUrlMetadata,
        connectionType: connections.connectionType,
        note: connections.note,
        createdAt: connections.createdAt,
        updatedAt: connections.updatedAt,
      })
      .from(connections)
      .where(and(...conditions))
      .orderBy(desc(connections.createdAt))
      .limit(limit + 1)
      .offset(offset);

    const { pageRows, hasMore, totalCount } = pageWindow(rows, offset, limit);

    return {
      items: pageRows.map((row) => ({
        connection: {
          id: row.id,
          type: (row.connectionType as ConnectionTypeEnum) || undefined,
          note: row.note || undefined,
          createdAt: row.createdAt,
          updatedAt: row.updatedAt,
          curatorId: row.curatorId,
        },
        sourceUrl: row.sourceValue,
        sourceUrlMetadata: row.sourceUrlMetadata || undefined,
        targetUrl: row.targetValue,
        targetUrlMetadata: row.targetUrlMetadata || undefined,
      })),
      totalCount,
      hasMore,
    };
  }

  async getTaggedCollections(
    tag: string,
    options: TagQueryOptions,
  ): Promise<PaginatedQueryResult<CollectionQueryResultDTO>> {
    const { page, limit, userDid } = options;
    const offset = (page - 1) * limit;

    const conditions: SQL[] = [
      tagTextMatch(sql<string>`${collections.description}`, tag),
    ];
    if (userDid) {
      conditions.push(eq(collections.authorId, userDid));
    }

    // limit + 1, no COUNT twin (2026-12-18 incident)
    const rows = await this.db
      .select({
        id: collections.id,
        name: collections.name,
        description: collections.description,
        accessType: collections.accessType,
        cardCount: collections.cardCount,
        createdAt: collections.createdAt,
        updatedAt: collections.updatedAt,
        authorId: collections.authorId,
        uri: publishedRecords.uri,
      })
      .from(collections)
      .leftJoin(
        publishedRecords,
        eq(collections.publishedRecordId, publishedRecords.id),
      )
      .where(and(...conditions))
      .orderBy(desc(collections.createdAt))
      .limit(limit + 1)
      .offset(offset);

    const { pageRows, hasMore, totalCount } = pageWindow(rows, offset, limit);

    return {
      items: pageRows.map((row) => ({
        id: row.id,
        uri: row.uri || undefined,
        name: row.name,
        description: row.description || undefined,
        accessType: row.accessType,
        updatedAt: row.updatedAt,
        createdAt: row.createdAt,
        cardCount: row.cardCount,
        authorId: row.authorId,
      })),
      totalCount,
      hasMore,
    };
  }
}
