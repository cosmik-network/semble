import { CardTypeEnum } from './value-objects/CardType';
import { UrlType } from './value-objects/UrlType';
import { DID } from '../../atproto/domain/DID';
import { CollectionId } from './value-objects/CollectionId';
import { ConnectionTypeEnum } from './value-objects/ConnectionType';

export interface CardQueryOptions {
  page: number;
  limit: number;
  sortBy: CardSortField;
  sortOrder: SortOrder;
  urlType?: UrlType;
  uncollected?: boolean;
  searchText?: string;
  /** Card types to include; defaults to URL only (backwards compatible) */
  cardTypes?: CardTypeEnum[];
  /**
   * Filter cards by author DID (empty array = no filter). Only consumed by
   * getAnnotationsForUrl; other queries ignore it.
   */
  authorIds?: string[];
}

export interface SearchUrlsOptions {
  searchQuery: string;
  page: number;
  limit: number;
  sortBy: CardSortField;
  sortOrder: SortOrder;
  urlType?: UrlType;
  authorDid?: DID;
  collectionId?: CollectionId;
}

// Keyword search over annotation cards — card-level (no per-URL dedup),
// matching note text, selector passages and the URL
export interface SearchAnnotationsOptions {
  searchQuery: string;
  page: number;
  limit: number;
  sortBy: CardSortField;
  sortOrder: SortOrder;
  urlType?: UrlType;
  authorDid?: DID;
}

// Raw result from URL search - will be enriched with library info in use case
export interface UrlSearchResultDTO {
  url: string;
  contentData: any; // JSONB contentData with metadata
  updatedAt: Date;
}

export interface PaginatedQueryResult<T> {
  items: T[];
  totalCount: number;
  hasMore: boolean;
}

export enum CardSortField {
  CREATED_AT = 'createdAt',
  UPDATED_AT = 'updatedAt',
  LIBRARY_COUNT = 'libraryCount',
}

export enum SortOrder {
  ASC = 'asc',
  DESC = 'desc',
}

// Simplified DTO for cards in a collection (no collections array to avoid circular data)
export interface UrlCardView {
  id: string;
  type: CardTypeEnum.URL;
  url: string;
  uri?: string;
  cardContent: {
    url: string;
    title?: string;
    description?: string;
    author?: string;
    publishedDate?: Date;
    siteName?: string;
    imageUrl?: string;
    type?: string;
    retrievedAt?: Date;
    doi?: string;
    isbn?: string;
  };
  /**
   * Entity-level library count: distinct users with any URL card for this
   * URL (same value as urlLibraryCount). Supersedes the card-level count;
   * urlLibraryCount stays for backwards compatibility until phased out.
   */
  libraryCount: number;
  urlLibraryCount: number;
  urlInLibrary?: boolean;
  urlConnectionCount?: number;
  urlIsConnected?: boolean;
  /** Entity-level connection count: connections with this URL as an endpoint */
  connectionCount?: number;
  createdAt: Date;
  updatedAt: Date;
  authorId: string; // NEW - needed to enrich with author profile
  note?: {
    id: string;
    text: string;
  };
}

// Simplified DTO for annotation cards in list views — selectors and note,
// no URL metadata. Annotations anchor to the URL; there is no parent card.
export interface AnnotationCardView {
  id: string;
  type: CardTypeEnum.ANNOTATION;
  url: string;
  /** The passage's stable content ID — the /annotation/{cid} route key */
  cid: string;
  uri?: string;
  /**
   * Entity-level library count: distinct users with any annotation card
   * matching this passage (url + normalized exact text), not saves of this
   * individual card.
   */
  libraryCount: number;
  /** Connections where any passage-matching annotation card is an endpoint */
  connectionCount?: number;
  selectors: {
    type: string;
    exact: string;
    prefix?: string;
    suffix?: string;
  }[];
  note?: string;
  createdAt: Date;
  updatedAt: Date;
  authorId: string;
}

/**
 * A passage-level annotation view — one entry per unique annotation (url +
 * normalized exact text), not per card. Who saved the passage and any notes
 * they added live on `annotationCards`, a capped preview; the full lists are
 * served per passage by the notes/libraries endpoints.
 */
export interface AnnotationView {
  /** The representative (most recently updated) card matching the passage —
   * an identity for keys and links, not a claim about the passage's owner */
  id: string;
  url: string;
  /** The passage's stable content ID — the /annotation/{cid} route key */
  cid: string;
  selectors: {
    type: string;
    exact: string;
    prefix?: string;
    suffix?: string;
  }[];
  /** Entity-level: distinct users with a card matching this passage */
  libraryCount: number;
  /** Connections where any passage-matching card is an endpoint */
  connectionCount?: number;
  /** The earliest card saved on the passage */
  createdAt: Date;
  /** The passage's most recent card activity */
  updatedAt: Date;
  /** The passage's cards — a preview, capped and notes-first */
  annotationCards: AnnotationCardEntry[];
}

/** One user's card on a passage — no profile data inline */
export interface AnnotationCardEntry {
  cardId: string;
  userId: string;
  /** The user's published annotation record, when published */
  uri?: string;
  note?: string;
  createdAt: Date;
}

/** How many of a passage's cards the passage view previews */
export const ANNOTATION_CARDS_PREVIEW_LIMIT = 10;

// Discriminated union of the card types list endpoints can return
export type CollectionCardQueryResultDTO = UrlCardView | AnnotationCardView;
// Raw data from repository - minimal, just what's stored
export interface WithCollections {
  collections: {
    id: string;
    name: string;
    authorId: string;
    accessType: string;
  }[];
}

export interface WithLibraries {
  libraries: { userId: string }[];
}
export type UrlCardQueryResultDTO =
  | (UrlCardView & WithCollections)
  | (AnnotationCardView & WithCollections);

// DTO for single URL card view with library and collection info
export type UrlCardViewDTO = UrlCardView & WithCollections & WithLibraries;

// Repository returns card data - will be enriched with user profile in use case
export interface LibraryForUrlDTO {
  userId: string;
  card: {
    id: string;
    url: string;
    uri?: string;
    cardContent: {
      url: string;
      title?: string;
      description?: string;
      author?: string;
      publishedDate?: Date;
      siteName?: string;
      imageUrl?: string;
      type?: string;
      retrievedAt?: Date;
      doi?: string;
      isbn?: string;
    };
    libraryCount: number;
    urlLibraryCount: number;
    urlInLibrary?: boolean;
    createdAt: Date;
    updatedAt: Date;
    note?: {
      id: string;
      text: string;
    };
  };
  // Note: userId is the card author in this context (it's their card in their library)
}

// Raw repository DTO - what the repository returns (not enriched)
export interface NoteCardForUrlRawDTO {
  id: string;
  note: string;
  authorId: string;
  createdAt: Date;
  updatedAt: Date;
}

// Raw repository DTO - a note-bearing annotation card matching a passage
// (matched on url + normalized exact text of its TextQuoteSelector)
export interface NoteForAnnotationRawDTO {
  id: string;
  /** The card's published annotation record, when published */
  uri?: string;
  note: string;
  authorId: string;
  createdAt: Date;
  updatedAt: Date;
}

// Raw repository DTO - a library membership of a matching annotation card.
// userId is the card author (it's their card in their library).
export interface LibraryForAnnotationDTO {
  userId: string;
  card: AnnotationCardView;
}

// Public DTO - what the use case returns (enriched with author profile)
export interface NoteCardForUrlDTO {
  id: string;
  note: string;
  author: {
    id: string;
    name: string;
    handle: string;
    avatarUrl?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

// Batch URL library info for efficient multi-URL queries
export interface UrlLibraryInfo {
  urlLibraryCount: number; // distinct users with this URL
  urlInLibrary?: boolean; // whether calling user has it
  urlConnectionCount?: number; // total connections anchored on this URL (directly or via an annotation of it)
  urlIsConnected?: boolean; // whether calling user has any connection anchored on this URL
  metadata: {
    url: string;
    title?: string;
    description?: string;
    author?: string;
    publishedDate?: Date;
    siteName?: string;
    imageUrl?: string;
    type?: string;
    retrievedAt?: Date;
    doi?: string;
    isbn?: string;
  };
}

// Batch user activity stats used for user recommendation scoring
export interface UserActivityStats {
  cardCount: number; // cards authored by the user
  collectionCount: number; // collections created by the user
  connectionCount: number; // connections curated by the user
  lastActivityAt: Date | null; // most recent card, collection add, or connection
}

/**
 * Connection counts for a URL. A connection counts toward a URL when the
 * counted endpoint is the URL itself or an ANNOTATION card anchored on that
 * URL, matching what the URL's connections page lists. The other side of a
 * matching connection may be any endpoint. A connection anchored on both
 * sides to the same URL counts once in each direction but only once in
 * `total` and `byType`. Connections with no type count toward the totals
 * but not the by-type maps.
 */
export interface UrlConnectionCounts {
  total: number; // distinct connections anchored to the URL on either side
  forwardTotal: number; // connections where the URL (or an annotation of it) is the source
  backwardTotal: number; // connections where the URL (or an annotation of it) is the target
  byType: Map<ConnectionTypeEnum, number>; // distinct connections per type, either side
  forwardByType: Map<ConnectionTypeEnum, number>;
  backwardByType: Map<ConnectionTypeEnum, number>;
}

/**
 * Canonical aggregate stats for a URL (exact string match on the URL).
 * All other URL count surfaces should agree with these definitions.
 */
export interface UrlStats {
  libraryCount: number; // distinct users with a URL card for this URL in their library
  noteCount: number; // NOTE cards whose url is this URL
  collectionCount: number; // distinct collections containing a URL card for this URL
  annotationCount: number; // unique annotations (passages) on this URL — its Annotations tab list
  connections: UrlConnectionCounts;
  urlInLibrary?: boolean; // only set when a calling user is given
  urlIsConnected?: boolean; // only set when a calling user is given
}

export interface ICardQueryRepository {
  getUrlCardsOfUser(
    userId: string,
    options: CardQueryOptions,
    callingUserId?: string,
  ): Promise<PaginatedQueryResult<UrlCardQueryResultDTO>>;

  getCardsInCollection(
    collectionId: string,
    options: CardQueryOptions,
    callingUserId?: string,
  ): Promise<PaginatedQueryResult<CollectionCardQueryResultDTO>>;

  getUrlCardView(
    cardId: string,
    callingUserId?: string,
  ): Promise<UrlCardViewDTO | null>;

  getUrlCardBasic(
    cardId: string,
    callingUserId?: string,
  ): Promise<UrlCardView | null>;

  getLibrariesForCard(cardId: string): Promise<string[]>;

  getLibrariesForUrl(
    url: string,
    options: CardQueryOptions,
  ): Promise<PaginatedQueryResult<LibraryForUrlDTO>>;

  getNoteCardsForUrl(
    url: string,
    options: CardQueryOptions,
  ): Promise<PaginatedQueryResult<NoteCardForUrlRawDTO>>;

  /**
   * Annotations made on a URL — one entry per unique passage (url +
   * normalized exact text), not per card. Counts are entity-level across
   * every card matching the passage.
   */
  getAnnotationsForUrl(
    url: string,
    options: CardQueryOptions,
  ): Promise<PaginatedQueryResult<AnnotationView>>;

  /** A single annotation card by id, with entity-level engagement counts */
  getAnnotationCardById(cardId: string): Promise<AnnotationCardView | null>;

  /**
   * Annotation cards by ids, with entity-level engagement counts. Ids that
   * don't resolve to an annotation card are omitted from the map.
   */
  getBatchAnnotationCardViews(
    cardIds: string[],
  ): Promise<Map<string, AnnotationCardView>>;

  /**
   * Ids of annotation cards matching a passage: same URL and a
   * TextQuoteSelector whose normalized exact equals `exactNormalized`.
   */
  getMatchingAnnotationCardIds(
    url: string,
    exactNormalized: string,
  ): Promise<string[]>;

  /**
   * Resolve a passage's annotation CID back to its parts — the stored
   * canonical url, the normalized exact (comparison key for the passage
   * queries) and the raw exact (for display). Null when no selector row
   * carries the CID.
   */
  getAnnotationPassageByCid(cid: string): Promise<{
    url: string;
    exactNormalized: string;
    exact: string;
  } | null>;

  /**
   * Annotation cards grouped by passage, for resolving vector-search hits
   * back to domain objects. Map keys are `${url}\n${exactNormalized}`;
   * only requested passages with at least one card are present.
   */
  getAnnotationCardsByPassages(
    passages: { url: string; exactNormalized: string }[],
  ): Promise<Map<string, AnnotationCardView[]>>;

  /** Note-bearing annotation cards matching a passage (see above) */
  getNotesForAnnotation(
    url: string,
    exactNormalized: string,
    options: CardQueryOptions,
  ): Promise<PaginatedQueryResult<NoteForAnnotationRawDTO>>;

  /** Library memberships of annotation cards matching a passage */
  getLibrariesForAnnotation(
    url: string,
    exactNormalized: string,
    options: CardQueryOptions,
  ): Promise<PaginatedQueryResult<LibraryForAnnotationDTO>>;

  /** URL of each card id; ids that don't resolve are omitted */
  getCardUrlsByIds(cardIds: string[]): Promise<Map<string, string>>;

  getBatchUrlCardViews(
    cardIds: string[],
    callingUserId?: string,
  ): Promise<Map<string, UrlCardView>>;

  getBatchUrlLibraryInfo(
    urls: string[],
    callingUserId?: string,
  ): Promise<Map<string, UrlLibraryInfo>>;

  /**
   * Canonical aggregate stats for each URL. Every input URL is present in the
   * result (zeroed if unknown). urlInLibrary/urlIsConnected are set only when
   * callingUserId is given.
   */
  getBatchUrlStats(
    urls: string[],
    callingUserId?: string,
  ): Promise<Map<string, UrlStats>>;

  /**
   * Get distinct DIDs of users who saved any of the URLs as URL cards
   * or made connections with any of the URLs (as source or target)
   */
  getUsersForUrls(urls: string[]): Promise<string[]>;

  /**
   * Of the given URLs, return the subset the user has saved as URL cards
   */
  getUrlsSavedByUser(userId: string, urls: string[]): Promise<Set<string>>;

  /**
   * Resolve the URL type of each URL from its URL cards (annotation cards
   * carry no urlType of their own). Only URLs with a known type are present
   * in the result.
   */
  getUrlTypes(urls: string[]): Promise<Map<string, UrlType>>;

  getBatchUserActivityStats(
    userIds: string[],
  ): Promise<Map<string, UserActivityStats>>;

  /**
   * Most recent card creation time per user. Users with no cards are omitted.
   */
  getBatchLatestCardCreatedAt(userIds: string[]): Promise<Map<string, Date>>;

  searchUrls(
    options: SearchUrlsOptions,
  ): Promise<PaginatedQueryResult<UrlSearchResultDTO>>;

  /**
   * Keyword search over annotation cards: matches note text, selector
   * passages and the URL. Card-level results (one per annotation card), with
   * entity-level engagement counts on the views.
   */
  searchAnnotations(
    options: SearchAnnotationsOptions,
  ): Promise<PaginatedQueryResult<AnnotationCardView>>;

  /**
   * Get aggregate card statistics for a user profile
   * Used for efficient counting of cards authored by user. The profile Cards
   * tab shows URL + annotation cards, so its count is urlCardCount +
   * annotationCardCount. NOTE cards (notes attached to a URL) are excluded.
   */
  getProfileCardStats(authorId: string): Promise<{
    urlCardCount: number;
    annotationCardCount: number;
  }>;
}
