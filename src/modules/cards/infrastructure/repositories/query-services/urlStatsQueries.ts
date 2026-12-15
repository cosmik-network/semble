import { and, count, countDistinct, eq, inArray, or, sql } from 'drizzle-orm';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { cards } from '../schema/card.sql';
import { collectionCards } from '../schema/collection.sql';
import { libraryMemberships } from '../schema/libraryMembership.sql';
import { connections } from '../schema/connection.sql';
import { annotationSelectors } from '../schema/annotationSelector.sql';
import { CardTypeEnum } from '../../../domain/value-objects/CardType';
import { ConnectionTypeEnum } from '../../../domain/value-objects/ConnectionType';
import {
  UrlConnectionCounts,
  UrlStats,
} from '../../../domain/ICardQueryRepository';

/**
 * Shared URL aggregate queries. These are the single definitions of each URL
 * count; see UrlStats in ICardQueryRepository for semantics. All functions are
 * batch (one round trip regardless of how many URLs) and match URLs exactly.
 */

// Engagement subset embedded in card views (no note/collection counts)
export interface UrlEngagement {
  urlLibraryCount: number;
  urlConnectionCount: number;
  urlInLibrary?: boolean;
  urlIsConnected?: boolean;
}

function toCountMap(rows: { url: string | null; count: number }[]) {
  const map = new Map<string, number>();
  for (const row of rows) {
    if (row.url) map.set(row.url, Number(row.count));
  }
  return map;
}

// Distinct users who have a URL card for each URL in their library
export async function fetchUrlLibraryCounts(
  db: PostgresJsDatabase,
  urls: string[],
): Promise<Map<string, number>> {
  if (urls.length === 0) return new Map();
  const rows = await db
    .select({
      url: cards.url,
      count: countDistinct(libraryMemberships.userId),
    })
    .from(cards)
    .innerJoin(libraryMemberships, eq(cards.id, libraryMemberships.cardId))
    .where(and(eq(cards.type, CardTypeEnum.URL), inArray(cards.url, urls)))
    .groupBy(cards.url);
  return toCountMap(rows);
}

// NOTE cards whose url is each URL
export async function fetchUrlNoteCounts(
  db: PostgresJsDatabase,
  urls: string[],
): Promise<Map<string, number>> {
  if (urls.length === 0) return new Map();
  const rows = await db
    .select({ url: cards.url, count: count() })
    .from(cards)
    .where(and(eq(cards.type, CardTypeEnum.NOTE), inArray(cards.url, urls)))
    .groupBy(cards.url);
  return toCountMap(rows);
}

// Unique annotations (url + normalized exact text) on each URL — what its
// Annotations tab lists. Many users saving the same passage count once.
export async function fetchUrlAnnotationCounts(
  db: PostgresJsDatabase,
  urls: string[],
): Promise<Map<string, number>> {
  if (urls.length === 0) return new Map();
  const rows = await db
    .select({
      url: cards.url,
      count: countDistinct(annotationSelectors.exactNormalized),
    })
    .from(cards)
    .innerJoin(
      annotationSelectors,
      and(
        eq(annotationSelectors.cardId, cards.id),
        eq(annotationSelectors.selectorType, 'TextQuoteSelector'),
      ),
    )
    .where(
      and(eq(cards.type, CardTypeEnum.ANNOTATION), inArray(cards.url, urls)),
    )
    .groupBy(cards.url);
  return toCountMap(rows);
}

// Distinct collections containing a URL card for each URL
export async function fetchUrlCollectionCounts(
  db: PostgresJsDatabase,
  urls: string[],
): Promise<Map<string, number>> {
  if (urls.length === 0) return new Map();
  const rows = await db
    .select({
      url: cards.url,
      count: countDistinct(collectionCards.collectionId),
    })
    .from(collectionCards)
    .innerJoin(cards, eq(collectionCards.cardId, cards.id))
    .where(and(eq(cards.type, CardTypeEnum.URL), inArray(cards.url, urls)))
    .groupBy(cards.url);
  return toCountMap(rows);
}

export function emptyUrlConnectionCounts(): UrlConnectionCounts {
  return {
    total: 0,
    forwardTotal: 0,
    backwardTotal: 0,
    byType: new Map(),
    forwardByType: new Map(),
    backwardByType: new Map(),
  };
}

// Connection counts by direction and type, in a single query. A connection
// counts toward a URL when the counted endpoint is the URL itself or an
// ANNOTATION card anchored on that URL — matching what a URL's connections
// page lists. A connection anchored on both sides to the same URL (e.g. two
// of its annotations) counts once in each direction but once in `total`.
// Rows are per connection (not aggregated in SQL) so the distinct total can
// be computed and by-type maps accumulate correctly across union branches.
export async function fetchUrlConnectionCounts(
  db: PostgresJsDatabase,
  urls: string[],
): Promise<Map<string, UrlConnectionCounts>> {
  const result = new Map<string, UrlConnectionCounts>();
  if (urls.length === 0) return result;

  const annotationCards = db
    .select({ id: cards.id, url: cards.url })
    .from(cards)
    .where(
      and(eq(cards.type, CardTypeEnum.ANNOTATION), inArray(cards.url, urls)),
    )
    .as('annotation_cards');

  const forwardDirect = db
    .select({
      direction: sql<string>`'forward'`.as('direction'),
      url: connections.sourceValue,
      connectionType: connections.connectionType,
      connectionId: connections.id,
    })
    .from(connections)
    .where(
      and(
        eq(connections.sourceType, 'URL'),
        inArray(connections.sourceValue, urls),
      ),
    );

  const forwardAnchored = db
    .select({
      direction: sql<string>`'forward'`.as('direction'),
      url: annotationCards.url,
      connectionType: connections.connectionType,
      connectionId: connections.id,
    })
    .from(connections)
    .innerJoin(
      annotationCards,
      eq(connections.sourceValue, sql`${annotationCards.id}::text`),
    )
    .where(eq(connections.sourceType, 'CARD'));

  const backwardDirect = db
    .select({
      direction: sql<string>`'backward'`.as('direction'),
      url: connections.targetValue,
      connectionType: connections.connectionType,
      connectionId: connections.id,
    })
    .from(connections)
    .where(
      and(
        eq(connections.targetType, 'URL'),
        inArray(connections.targetValue, urls),
      ),
    );

  const backwardAnchored = db
    .select({
      direction: sql<string>`'backward'`.as('direction'),
      url: annotationCards.url,
      connectionType: connections.connectionType,
      connectionId: connections.id,
    })
    .from(connections)
    .innerJoin(
      annotationCards,
      eq(connections.targetValue, sql`${annotationCards.id}::text`),
    )
    .where(eq(connections.targetType, 'CARD'));

  const rows = await forwardDirect
    .unionAll(forwardAnchored)
    .unionAll(backwardDirect)
    .unionAll(backwardAnchored);

  // Distinct connection IDs per URL (and per URL+type) — a both-sides
  // anchored connection appears in a forward and a backward row but must
  // count once in `total` and `byType`
  const seenConnectionIds = new Map<string, Set<string>>();
  const seenIdsByType = new Map<string, Map<ConnectionTypeEnum, Set<string>>>();

  for (const row of rows) {
    if (!row.url) continue;
    let counts = result.get(row.url);
    if (!counts) {
      counts = emptyUrlConnectionCounts();
      result.set(row.url, counts);
    }
    if (!seenConnectionIds.has(row.url)) {
      seenConnectionIds.set(row.url, new Set());
      seenIdsByType.set(row.url, new Map());
    }
    seenConnectionIds.get(row.url)!.add(row.connectionId);

    const type = row.connectionType as ConnectionTypeEnum | null;
    if (type) {
      const idsForType = seenIdsByType.get(row.url)!;
      let typeIds = idsForType.get(type);
      if (!typeIds) {
        typeIds = new Set();
        idsForType.set(type, typeIds);
      }
      typeIds.add(row.connectionId);
    }
    if (row.direction === 'forward') {
      counts.forwardTotal += 1;
      if (type) {
        counts.forwardByType.set(
          type,
          (counts.forwardByType.get(type) ?? 0) + 1,
        );
      }
    } else {
      counts.backwardTotal += 1;
      if (type) {
        counts.backwardByType.set(
          type,
          (counts.backwardByType.get(type) ?? 0) + 1,
        );
      }
    }
  }
  for (const [url, ids] of seenConnectionIds) {
    const counts = result.get(url)!;
    counts.total = ids.size;
    for (const [type, typeIds] of seenIdsByType.get(url)!) {
      counts.byType.set(type, typeIds.size);
    }
  }
  return result;
}

// Of the given URLs, the subset the user has saved as URL cards.
// Served by cards_author_url_idx (author_id, url).
export async function fetchUrlsSavedByUser(
  db: PostgresJsDatabase,
  userId: string,
  urls: string[],
): Promise<Set<string>> {
  if (urls.length === 0) return new Set();
  const rows = await db
    .selectDistinct({ url: cards.url })
    .from(cards)
    .where(
      and(
        eq(cards.authorId, userId),
        eq(cards.type, CardTypeEnum.URL),
        inArray(cards.url, urls),
      ),
    );
  return new Set(rows.map((row) => row.url as string));
}

// Of the given URLs, the subset the user has a connection with — the counted
// endpoint may be the URL itself or an ANNOTATION card anchored on it. CARD
// endpoint values are card ids, which never collide with the requested URLs.
export async function fetchUrlsConnectedByUser(
  db: PostgresJsDatabase,
  userId: string,
  urls: string[],
): Promise<Set<string>> {
  if (urls.length === 0) return new Set();

  // Annotation cards anchored on the requested URLs, to expand CARD endpoints
  const anchoredCards = await db
    .select({ id: cards.id, url: cards.url })
    .from(cards)
    .where(
      and(eq(cards.type, CardTypeEnum.ANNOTATION), inArray(cards.url, urls)),
    );
  const anchoredCardUrls = new Map(
    anchoredCards.map((card) => [card.id, card.url as string]),
  );

  const endpointConditions = [
    and(
      eq(connections.sourceType, 'URL'),
      inArray(connections.sourceValue, urls),
    ),
    and(
      eq(connections.targetType, 'URL'),
      inArray(connections.targetValue, urls),
    ),
  ];
  if (anchoredCardUrls.size > 0) {
    const cardIds = [...anchoredCardUrls.keys()];
    endpointConditions.push(
      and(
        eq(connections.sourceType, 'CARD'),
        inArray(connections.sourceValue, cardIds),
      ),
      and(
        eq(connections.targetType, 'CARD'),
        inArray(connections.targetValue, cardIds),
      ),
    );
  }

  const rows = await db
    .select({
      sourceType: connections.sourceType,
      sourceValue: connections.sourceValue,
      targetType: connections.targetType,
      targetValue: connections.targetValue,
    })
    .from(connections)
    .where(and(eq(connections.curatorId, userId), or(...endpointConditions)));

  const requested = new Set(urls);
  const connected = new Set<string>();
  for (const row of rows) {
    if (row.sourceType === 'URL' && requested.has(row.sourceValue as string)) {
      connected.add(row.sourceValue as string);
    }
    if (
      row.sourceType === 'CARD' &&
      anchoredCardUrls.has(row.sourceValue as string)
    ) {
      connected.add(anchoredCardUrls.get(row.sourceValue as string)!);
    }
    if (row.targetType === 'URL' && requested.has(row.targetValue as string)) {
      connected.add(row.targetValue as string);
    }
    if (
      row.targetType === 'CARD' &&
      anchoredCardUrls.has(row.targetValue as string)
    ) {
      connected.add(anchoredCardUrls.get(row.targetValue as string)!);
    }
  }
  return connected;
}

/**
 * Library count, connection total and caller flags for each URL. Used to
 * enrich card views. Every input URL is present in the result.
 */
export async function fetchUrlEngagement(
  db: PostgresJsDatabase,
  urls: string[],
  callingUserId?: string,
): Promise<Map<string, UrlEngagement>> {
  const uniqueUrls = [...new Set(urls)];
  const [libraryCounts, connectionCounts, savedUrls, connectedUrls] =
    await Promise.all([
      fetchUrlLibraryCounts(db, uniqueUrls),
      fetchUrlConnectionCounts(db, uniqueUrls),
      callingUserId
        ? fetchUrlsSavedByUser(db, callingUserId, uniqueUrls)
        : undefined,
      callingUserId
        ? fetchUrlsConnectedByUser(db, callingUserId, uniqueUrls)
        : undefined,
    ]);

  const result = new Map<string, UrlEngagement>();
  for (const url of uniqueUrls) {
    const connectionsForUrl = connectionCounts.get(url);
    result.set(url, {
      urlLibraryCount: libraryCounts.get(url) ?? 0,
      urlConnectionCount: connectionsForUrl ? connectionsForUrl.total : 0,
      urlInLibrary: savedUrls?.has(url),
      urlIsConnected: connectedUrls?.has(url),
    });
  }
  return result;
}

/** Full canonical stats for each URL. Every input URL is present. */
export async function fetchUrlStats(
  db: PostgresJsDatabase,
  urls: string[],
  callingUserId?: string,
): Promise<Map<string, UrlStats>> {
  const uniqueUrls = [...new Set(urls)];
  const [
    libraryCounts,
    noteCounts,
    collectionCounts,
    annotationCounts,
    connectionCounts,
    savedUrls,
    connectedUrls,
  ] = await Promise.all([
    fetchUrlLibraryCounts(db, uniqueUrls),
    fetchUrlNoteCounts(db, uniqueUrls),
    fetchUrlCollectionCounts(db, uniqueUrls),
    fetchUrlAnnotationCounts(db, uniqueUrls),
    fetchUrlConnectionCounts(db, uniqueUrls),
    callingUserId
      ? fetchUrlsSavedByUser(db, callingUserId, uniqueUrls)
      : undefined,
    callingUserId
      ? fetchUrlsConnectedByUser(db, callingUserId, uniqueUrls)
      : undefined,
  ]);

  const result = new Map<string, UrlStats>();
  for (const url of uniqueUrls) {
    result.set(url, {
      libraryCount: libraryCounts.get(url) ?? 0,
      noteCount: noteCounts.get(url) ?? 0,
      collectionCount: collectionCounts.get(url) ?? 0,
      annotationCount: annotationCounts.get(url) ?? 0,
      connections: connectionCounts.get(url) ?? emptyUrlConnectionCounts(),
      urlInLibrary: savedUrls?.has(url),
      urlIsConnected: connectedUrls?.has(url),
    });
  }
  return result;
}
