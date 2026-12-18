import { annotationQuote } from '@/features/cards/lib/annotation';
import {
  getAnnotation,
  getNotesForAnnotation,
  getUrlMetadata,
} from '@/features/cards/lib/dal';
import { getNoteCardsForUrl } from '@/features/notes/lib/dal';
import { getBlueskyPost } from '@/features/platforms/bluesky/lib/dal';
import { getPostUriFromUrl } from '@/lib/utils/atproto';
import {
  detectUrlPlatform,
  isAnnotationPage,
  parseAnnotationPage,
  SupportedPlatform,
} from '@/lib/utils/link';
import { AppBskyFeedDefs } from '@atproto/api';
import { apiCanvasServer } from './apiCanvasServer';
import type { CanvasServer, LinkInfo } from './canvasServer';
import {
  annotationConnections,
  linkConnections,
  orNull,
  shownUser,
} from './linkConnections';

function isPostLink(url: string) {
  const platform = detectUrlPlatform(url).type;
  return (
    platform === SupportedPlatform.BLUESKY_POST ||
    platform === SupportedPlatform.BLACKSKY_POST
  );
}

const NOTES_PAGE_SIZE = 100;

// The owner's among the notes everyone has made, which are listed publicly
const ownersNote = (
  ownerDid: string,
  getPage: (params: {
    page: number;
    limit: number;
  }) => ReturnType<typeof getNoteCardsForUrl>,
) =>
  orNull(
    (async (): Promise<LinkInfo['note']> => {
      for (let page = 1; ; page++) {
        const { notes, pagination } = await getPage({
          page,
          limit: NOTES_PAGE_SIZE,
        });
        const own = notes.find((note) => note.author.id === ownerDid);
        if (own) {
          return { id: own.id, text: own.note, author: shownUser(own.author) };
        }
        if (!pagination.hasMore) return null;
      }
    })(),
  );

async function getAnnotationLink(
  ownerDid: string,
  url: string,
  cid: string,
): Promise<LinkInfo> {
  const { annotation, exact } = await getAnnotation(cid);
  if (!annotation) throw new Error(`No annotation ${cid}`);
  const quote = exact ?? annotationQuote(annotation);
  const [metadata, connections, note] = await Promise.all([
    getUrlMetadata({ url: annotation.url }).then(({ metadata }) => metadata),
    annotationConnections(annotation.url, cid),
    ownersNote(ownerDid, (params) =>
      getNotesForAnnotation(annotation.url, quote, params),
    ),
  ]);
  return {
    url,
    metadata,
    saved: false,
    note,
    connections,
    annotation: { ...annotation, author: shownUser(annotation.author) },
  };
}

// A shared board's viewer is anonymous: only the public endpoints are called,
// and the note shown is the board's owner's
async function getLink(ownerDid: string, url: string): Promise<LinkInfo> {
  const annotationPage = isAnnotationPage(url) && parseAnnotationPage(url);
  if (annotationPage)
    return getAnnotationLink(ownerDid, url, annotationPage.cid);
  const [metadata, connections, note, post] = await Promise.all([
    getUrlMetadata({ url }).then(({ metadata }) => metadata),
    linkConnections(url),
    ownersNote(ownerDid, (params) => getNoteCardsForUrl(url, params)),
    isPostLink(url)
      ? getBlueskyPost(getPostUriFromUrl(url)).then((data) => {
          const thread = data?.thread;
          return thread && AppBskyFeedDefs.isThreadViewPost(thread)
            ? thread.post
            : null;
        })
      : null,
  ]);
  return {
    url,
    metadata,
    saved: false,
    note,
    connections,
    post,
  };
}

// The view-only twin of apiCanvasServer: reads through public endpoints,
// reusing the API server for collections, and refusing every write
export const createSharedCanvasServer = (ownerDid: string): CanvasServer => ({
  sharedBy: ownerDid,
  async getLinks(urls) {
    const links = new Map<string, LinkInfo>();
    await Promise.all(
      urls.map((url) =>
        getLink(ownerDid, url).then(
          (link) => links.set(url, link),
          (error) => console.warn(error),
        ),
      ),
    );
    return links;
  },
  // A shared board places nothing
  getAnnotations: async () => [],
  getCollection: (collectionId, page) =>
    apiCanvasServer.getCollection(collectionId, page),
  getCollectionAt: (address, page) =>
    apiCanvasServer.getCollectionAt(address, page),
  async createConnection() {
    throw new Error("A shared canvas can't be edited");
  },
  async updateConnection() {
    throw new Error("A shared canvas can't be edited");
  },
  async deleteConnection() {
    throw new Error("A shared canvas can't be edited");
  },
  async searchLibrary() {
    return { results: [], hasMore: false };
  },
  async searchEveryone() {
    return { results: [], hasMore: false };
  },
});
