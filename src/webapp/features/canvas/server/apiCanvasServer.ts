import {
  addAnnotationToLibrary,
  getAnnotation,
  getAnnotationFromMyLibrary,
  getAnnotationsForUrl,
  getCardFromMyLibrary,
  getMyUrlCards,
  getUrlMetadata,
  removeCardFromLibrary,
} from '@/features/cards/lib/dal';
import { annotationQuote } from '@/features/cards/lib/annotation';
import {
  createConnection,
  deleteConnection,
  searchUrls,
  updateConnection,
} from '@/features/connections/lib/dal';
import {
  cardEndpoint,
  urlEndpoint,
  type ConnectionEndpoint,
} from '@/features/connections/lib/connectionEndpoint';
import {
  getCollectionPage,
  getCollectionPageByAtUri,
} from '@/features/collections/lib/dal';
import { ApiError, isNotFoundApiError } from '@/api-client/errors';
import { getBlueskyPost } from '@/features/platforms/bluesky/lib/dal';
import { getPostUriFromUrl, getRecordKey } from '@/lib/utils/atproto';
import {
  detectUrlPlatform,
  getAnnotationPageUrl,
  isAnnotationPage,
  parseAnnotationPage,
  SupportedPlatform,
} from '@/lib/utils/link';
import { AppBskyFeedDefs } from '@atproto/api';
import {
  type AnnotationCard,
  CollectionAccessType,
  type GetCollectionPageResponse,
  type UrlMetadata,
  isUrlCard,
} from '@semble/types';
import type {
  CanvasServer,
  CardSearchResult,
  CollectionPage,
  LinkInfo,
} from './canvasServer';
import {
  annotationConnections,
  linkConnections,
  shownUser,
} from './linkConnections';

// Until a batch endpoint exists (#982), each link takes a call for its library
// status and one per page of its connections, plus its metadata the first time
// and, for a Bluesky post, one to Bluesky
const MAX_LINKS_IN_FLIGHT = 6;

function limitConcurrency(max: number) {
  let running = 0;
  const queue: (() => void)[] = [];
  return async <T>(call: () => Promise<T>): Promise<T> => {
    if (running < max) running++;
    else await new Promise<void>((go) => queue.push(go));
    try {
      return await call();
    } finally {
      // Handed straight to the next call, so none can slip in between
      const next = queue.shift();
      if (next) next();
      else running--;
    }
  };
}

const limit = limitConcurrency(MAX_LINKS_IN_FLIGHT);

const SEARCH_RESULTS = 8;

// Left out, the server lists URL cards only
const CARD_TYPES: ('URL' | 'ANNOTATION')[] = ['URL', 'ANNOTATION'];

// A page's metadata rarely changes, so refreshes fetch only what does: whether
// the link is saved, and the note
const metadataOf = new Map<string, UrlMetadata>();

async function getMetadata(url: string) {
  const known = metadataOf.get(url);
  if (known) return known;
  const { metadata } = await getUrlMetadata({ url });
  metadataOf.set(url, metadata);
  return metadata;
}

function isPostLink(url: string) {
  const platform = detectUrlPlatform(url).type;
  return (
    platform === SupportedPlatform.BLUESKY_POST ||
    platform === SupportedPlatform.BLACKSKY_POST
  );
}

// Fetched on every refresh, as its labels can change. A refresh that fails
// keeps the post as it last loaded.
const postOf = new Map<string, AppBskyFeedDefs.PostView>();

async function getPost(url: string) {
  try {
    const data = await getBlueskyPost(getPostUriFromUrl(url));
    const thread = data?.thread;
    if (!thread || !AppBskyFeedDefs.isThreadViewPost(thread)) {
      postOf.delete(url);
      return null;
    }
    postOf.set(url, thread.post);
    return thread.post;
  } catch (error) {
    console.warn(error);
    return postOf.get(url) ?? null;
  }
}

async function getAnnotationLink(url: string, cid: string): Promise<LinkInfo> {
  const { annotation, exact } = await getAnnotation(cid);
  if (!annotation) throw new Error(`No annotation ${cid}`);
  const quote = exact ?? annotationQuote(annotation);
  const [metadata, { card }, connections] = await Promise.all([
    getMetadata(annotation.url),
    getAnnotationFromMyLibrary(annotation.url, quote),
    annotationConnections(annotation.url, cid),
  ]);
  const shown = card ?? annotation;
  return {
    url,
    metadata,
    saved: !!card,
    note: card?.note
      ? { id: card.id, text: card.note, author: shownUser(card.author) }
      : null,
    connections,
    annotation: { ...shown, author: shownUser(shown.author) },
  };
}

async function getLink(url: string): Promise<LinkInfo> {
  const annotationPage = isAnnotationPage(url) && parseAnnotationPage(url);
  if (annotationPage) return getAnnotationLink(url, annotationPage.cid);
  const [metadata, { card }, connections, post] = await Promise.all([
    getMetadata(url),
    getCardFromMyLibrary(url),
    linkConnections(url),
    isPostLink(url) ? getPost(url) : null,
  ]);
  return {
    url,
    metadata,
    saved: !!card,
    note: card?.note ? { ...card.note, author: card.author } : null,
    connections,
    post,
  };
}

// The viewer's card on an annotation, saved to their library if they have
// none. saved says whether it was saved here.
async function ownAnnotationCard(cid: string) {
  const { annotation, exact } = await getAnnotation(cid);
  if (!annotation) throw new Error(`No annotation ${cid}`);
  const quote = exact ?? annotationQuote(annotation);
  const { card } = await getAnnotationFromMyLibrary(annotation.url, quote);
  if (card) return { id: card.id, saved: false };
  const { annotationCardId } = await addAnnotationToLibrary(
    annotation.url,
    annotation.selectors,
    {},
  );
  return { id: annotationCardId, saved: true };
}

// One save per annotation, however many connections are drawn from it while
// it saves, taken back if none of them is made
interface CardInUse {
  card: Promise<{ id: string; saved: boolean }>;
  users: number;
  made: boolean;
}
const cardsInUse = new Map<string, CardInUse>();

function claimAnnotationCard(cid: string) {
  let inUse = cardsInUse.get(cid);
  if (!inUse) {
    inUse = { card: ownAnnotationCard(cid), users: 0, made: false };
    cardsInUse.set(cid, inUse);
  }
  inUse.users++;
  const used = inUse;
  const release = (made: boolean) => {
    used.made ||= made;
    if (--used.users > 0) return;
    cardsInUse.delete(cid);
    if (used.made) return;
    used.card
      .then(async (card) => {
        if (card.saved) await removeCardFromLibrary(card.id);
      })
      .catch(console.warn);
  };
  return { card: used.card, release };
}

interface End {
  endpoint: ConnectionEndpoint;
  // Called once the connection is made, or isn't
  release(made: boolean): void;
}

// An annotation connects by the viewer's own card on it
async function endFor(url: string): Promise<End> {
  const annotationPage = isAnnotationPage(url) && parseAnnotationPage(url);
  if (!annotationPage) return { endpoint: urlEndpoint(url), release() {} };
  const { card, release } = claimAnnotationCard(annotationPage.cid);
  try {
    return { endpoint: cardEndpoint((await card).id), release };
  } catch (error) {
    release(false);
    throw error;
  }
}

function collectionPage(response: GetCollectionPageResponse): CollectionPage {
  return {
    collection: {
      id: response.id,
      handle: response.author.handle,
      rkey: getRecordKey(response.uri ?? ''),
      name: response.name,
      description: response.description ?? null,
      open: response.accessType === CollectionAccessType.OPEN,
      author: shownUser(response.author),
      cardCount: response.cardCount,
      updatedAt: response.updatedAt,
    },
    entries: response.urlCards.map((card) =>
      isUrlCard(card)
        ? {
            cardId: card.id,
            url: card.url,
            author: shownUser(card.author),
            note: card.note ?? null,
          }
        : {
            cardId: card.id,
            url: getAnnotationPageUrl(card.cid),
            author: shownUser(card.author),
            note: card.note ? { id: card.id, text: card.note } : null,
          },
    ),
    hasMore: response.pagination.hasMore,
  };
}

const annotationResult = (annotation: AnnotationCard): CardSearchResult => ({
  kind: 'annotation',
  url: getAnnotationPageUrl(annotation.cid),
  annotation,
});

// A page address with a malformed handle is refused, and can't name one either
const isMalformedAddress = (error: unknown) =>
  error instanceof ApiError && error.statusCode === 400;

async function orNotFound(
  response: Promise<GetCollectionPageResponse>,
  isMissing: (error: unknown) => boolean = isNotFoundApiError,
) {
  try {
    return collectionPage(await response);
  } catch (error) {
    if (isMissing(error)) return null;
    throw error;
  }
}

const ANNOTATIONS_PAGE_SIZE = 100;

async function getAnnotations(url: string) {
  const pages: string[] = [];
  for (let page = 1; ; page++) {
    const response = await getAnnotationsForUrl(url, {
      page,
      limit: ANNOTATIONS_PAGE_SIZE,
    });
    pages.push(
      ...response.annotations.map((annotation) =>
        getAnnotationPageUrl(annotation.cid),
      ),
    );
    if (!response.pagination.hasMore) return pages;
  }
}

export const apiCanvasServer: CanvasServer = {
  getAnnotations,
  async getLinks(urls) {
    const links = new Map<string, LinkInfo>();
    await Promise.all(
      urls.map((url) =>
        limit(() => getLink(url)).then(
          (link) => links.set(url, link),
          (error) => console.warn(error),
        ),
      ),
    );
    return links;
  },
  getCollection: (collectionId, { page, limit }) =>
    orNotFound(
      getCollectionPage(collectionId, { page, limit, cardTypes: CARD_TYPES }),
    ),
  getCollectionAt: ({ handle, rkey }, { page, limit }) =>
    orNotFound(
      getCollectionPageByAtUri({
        handle,
        recordKey: rkey,
        params: { page, limit, cardTypes: CARD_TYPES },
      }),
      (error) => isNotFoundApiError(error) || isMalformedAddress(error),
    ),
  async createConnection({ sourceUrl, targetUrl, type, note }) {
    const ends = await Promise.allSettled([
      endFor(sourceUrl),
      endFor(targetUrl),
    ]);
    const release = (made: boolean) =>
      ends.forEach(
        (end) => end.status === 'fulfilled' && end.value.release(made),
      );
    try {
      const [source, target] = ends.map((end) => {
        if (end.status === 'rejected') throw end.reason;
        return end.value.endpoint;
      });
      const response = await createConnection({
        source,
        target,
        connectionType: type,
        note,
      });
      // The webapp's call returns nothing when it fails
      if (!response) throw new Error("Couldn't create the connection");
      release(true);
      return response.connectionId;
    } catch (error) {
      release(false);
      throw error;
    }
  },
  async updateConnection(connectionId, { type, swap, note }) {
    await updateConnection({
      connectionId,
      connectionType: type,
      swap,
      note: note ?? undefined,
      removeNote: note === null || undefined,
    });
  },
  async deleteConnection(connectionId) {
    await deleteConnection({ connectionId });
  },
  async searchLibrary(query, page) {
    const { cards, pagination } = await getMyUrlCards({
      page,
      limit: SEARCH_RESULTS,
      searchText: query || undefined,
      cardTypes: CARD_TYPES,
    });
    return {
      results: cards.map((card) =>
        isUrlCard(card)
          ? { kind: 'link', url: card.url, metadata: card.cardContent }
          : annotationResult(card),
      ),
      hasMore: pagination.hasMore,
    };
  },
  async searchEveryone(query, page) {
    const { results, pagination } = await searchUrls({
      searchQuery: query,
      page,
      limit: SEARCH_RESULTS,
      cardType: 'ALL',
    });
    return {
      results: results.map((result) => {
        if (result.cardType === 'ANNOTATION') {
          const { cardType, similarity, ...annotation } = result;
          return annotationResult(annotation);
        }
        return {
          kind: 'link',
          url: result.url,
          metadata: { ...result.metadata, url: result.url },
        };
      }),
      hasMore: pagination.hasMore,
    };
  },
};
