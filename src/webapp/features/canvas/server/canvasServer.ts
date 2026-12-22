import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';
import type { AppBskyFeedDefs } from '@atproto/api';
import type {
  AnnotationCard,
  ConnectionType,
  UrlMetadata,
  User,
} from '@semble/types';
import { canvasKeys } from '../lib/canvasKeys';
import type { SearchScope } from '@/features/search/lib/searchScope';

export interface ConnectionNote {
  text: string;
  // The connection's curator
  author: User;
}

export interface LinkConnection {
  id: string;
  type: ConnectionType | null;
  sourceUrl: string;
  targetUrl: string;
  // An annotation end's page, where the arrow lands while the annotation
  // isn't on the board
  sourcePage?: string;
  targetPage?: string;
  curatorId: string;
  // Missing from connections cached before notes were
  note?: ConnectionNote | null;
}

// What a link card shows about its link, the same on every copy
export interface LinkInfo {
  url: string;
  // An annotation's is its source page's
  metadata: UrlMetadata;
  // Whether the link is in the viewer's library
  saved: boolean;
  // The note on the viewer's own card for the link
  note: { id: string; text: string; author: User } | null;
  // Null if they couldn't be loaded
  connections: LinkConnection[] | null;
  // A post's link on Bluesky or one of its clients: the post, or null if it couldn't be
  // loaded. Missing from links fetched before posts were.
  post?: AppBskyFeedDefs.PostView | null;
  // Set when the URL is an annotation's page: the viewer's own card on the
  // passage, or else the passage's
  annotation?: AnnotationCard;
}

export interface NewConnection {
  sourceUrl: string;
  targetUrl: string;
  type: ConnectionType;
  note?: string;
}

// A collection as its card in the webapp shows it
export interface CollectionInfo {
  id: string;
  // Its Semble page is /profile/<handle>/collections/<rkey>
  handle: string;
  rkey: string;
  name: string;
  description: string | null;
  // Anyone can add to an open collection
  open: boolean;
  author: User;
  cardCount: number;
  updatedAt: string;
}

// Where a collection's Semble page is: /profile/<handle>/collections/<rkey>
export interface CollectionAddress {
  handle: string;
  rkey: string;
}

// One card in a collection: whoever added it, with their note
export interface CollectionEntry {
  cardId: string;
  url: string;
  author: User;
  note: { id: string; text: string } | null;
}

export interface CollectionPage {
  collection: CollectionInfo;
  // Most recent first, as the collection page lists them
  entries: CollectionEntry[];
  hasMore: boolean;
}

// What an edit to a connection changes; swap flips its direction
export interface ConnectionChange {
  type?: ConnectionType;
  swap?: boolean;
  // Null removes it
  note?: string | null;
}

// A card found to place: a link, or an annotation named by its page
export type CardSearchResult =
  | { kind: 'link'; url: string; metadata: UrlMetadata }
  | { kind: 'annotation'; url: string; annotation: AnnotationCard };

export interface LinkSearchPage {
  results: CardSearchResult[];
  hasMore: boolean;
}

const NO_LINKS: LinkSearchPage = { results: [], hasMore: false };

export interface CanvasServer {
  // Set for a shared board, whose links are loaded as its owner's
  sharedBy?: string;
  // Links it couldn't load are left out
  getLinks(urls: string[]): Promise<Map<string, LinkInfo>>;
  // The pages of the passages annotated on a link, one per passage
  getAnnotations(url: string): Promise<string[]>;
  // The viewer's most recent cards, or those matching the query. Pages count
  // from 1.
  searchLibrary(query: string, page: number): Promise<LinkSearchPage>;
  // Cards anyone on Semble has saved that match the query
  searchEveryone(query: string, page: number): Promise<LinkSearchPage>;
  // Pages count from 1. Null once the collection is deleted.
  getCollection(
    collectionId: string,
    page: { page: number; limit: number },
  ): Promise<CollectionPage | null>;
  // The same, found by its page's address. Null if there's no such collection.
  getCollectionAt(
    address: CollectionAddress,
    page: { page: number; limit: number },
  ): Promise<CollectionPage | null>;
  // Resolves with the new connection's id
  createConnection(connection: NewConnection): Promise<string>;
  updateConnection(
    connectionId: string,
    change: ConnectionChange,
  ): Promise<void>;
  // Also deletes the notifications the connection created
  deleteConnection(connectionId: string): Promise<void>;
}

// Links requested in the same tick go to the server as one getLinks call
const BATCH_SIZE = 100;

interface Waiting {
  resolve(link: LinkInfo): void;
  reject(error: unknown): void;
}

function createLinkBatcher(server: CanvasServer) {
  let pending = new Map<string, Waiting[]>();

  const send = (batch: Map<string, Waiting[]>) => {
    const urls = Array.from(batch.keys());
    for (let i = 0; i < urls.length; i += BATCH_SIZE) {
      const chunk = urls.slice(i, i + BATCH_SIZE);
      server.getLinks(chunk).then(
        (links) => {
          for (const url of chunk) {
            const link = links.get(url);
            for (const waiting of batch.get(url)!) {
              if (link) waiting.resolve(link);
              else waiting.reject(new Error(`Couldn't load ${url}`));
            }
          }
        },
        (error) => {
          for (const url of chunk) {
            for (const waiting of batch.get(url)!) waiting.reject(error);
          }
        },
      );
    }
  };

  return (url: string) => {
    if (pending.size === 0) {
      setTimeout(() => {
        const batch = pending;
        pending = new Map();
        send(batch);
      });
    }
    return new Promise<LinkInfo>((resolve, reject) => {
      pending.set(url, [...(pending.get(url) ?? []), { resolve, reject }]);
    });
  };
}

const batchers = new WeakMap<
  CanvasServer,
  (url: string) => Promise<LinkInfo>
>();

function loadLink(server: CanvasServer, url: string) {
  let load = batchers.get(server);
  if (!load) {
    load = createLinkBatcher(server);
    batchers.set(server, load);
  }
  return load(url);
}

export const linkKeyOn = (server: CanvasServer, url: string) =>
  server.sharedBy
    ? canvasKeys.sharedLink(server.sharedBy, url)
    : canvasKeys.link(url);

// Shared by the cards, which read it, and the controller, which fetches it
export function linkQuery(server: CanvasServer, url: string) {
  return queryOptions({
    queryKey: linkKeyOn(server, url),
    queryFn: () => loadLink(server, url),
    // Marks it as a link for the viewer's own board to watch
    meta: server.sharedBy ? undefined : { linkUrl: url },
    staleTime: 60_000,
  });
}

export function annotationsQuery(server: CanvasServer, url: string) {
  return queryOptions({
    queryKey: canvasKeys.annotations(url),
    queryFn: () => server.getAnnotations(url),
    staleTime: 60_000,
  });
}

export type { SearchScope };

export function linkSearchQuery(
  server: CanvasServer,
  scope: SearchScope,
  query: string,
) {
  return infiniteQueryOptions({
    queryKey:
      scope === 'mine'
        ? canvasKeys.librarySearch(query)
        : canvasKeys.sembleSearch(query),
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      if (scope === 'mine') return server.searchLibrary(query, pageParam);
      // Everyone has no recent links to list
      return query ? server.searchEveryone(query, pageParam) : NO_LINKS;
    },
    getNextPageParam: (lastPage, _pages, lastPageParam) =>
      lastPage.hasMore ? lastPageParam + 1 : undefined,
    meta: { searchScope: scope },
    // Only while typing, so one scope's results never show under the other
    placeholderData: (previous, previousQuery) =>
      previousQuery?.meta?.searchScope === scope ? previous : undefined,
  });
}
