import { getAnnotation, getUrlMetadata } from '@/features/cards/lib/dal';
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
  shownUser,
} from './linkConnections';

function isPostLink(url: string) {
  const platform = detectUrlPlatform(url).type;
  return (
    platform === SupportedPlatform.BLUESKY_POST ||
    platform === SupportedPlatform.BLACKSKY_POST
  );
}

async function getAnnotationLink(url: string, cid: string): Promise<LinkInfo> {
  const { annotation } = await getAnnotation(cid);
  if (!annotation) throw new Error(`No annotation ${cid}`);
  const [metadata, connections] = await Promise.all([
    getUrlMetadata({ url: annotation.url }).then(({ metadata }) => metadata),
    annotationConnections(annotation.url, cid),
  ]);
  return {
    url,
    metadata,
    saved: false,
    note: null,
    connections,
    annotation: { ...annotation, author: shownUser(annotation.author) },
  };
}

// A shared board's viewer is anonymous: only the public endpoints are called,
// so no viewer-specific state (saved, note) is fetched
async function getLink(url: string): Promise<LinkInfo> {
  const annotationPage = isAnnotationPage(url) && parseAnnotationPage(url);
  if (annotationPage) return getAnnotationLink(url, annotationPage.cid);
  const [metadata, connections, post] = await Promise.all([
    getUrlMetadata({ url }).then(({ metadata }) => metadata),
    linkConnections(url),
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
    note: null,
    connections,
    post,
  };
}

// The view-only twin of apiCanvasServer: reads through public endpoints,
// reusing the API server for collections, and refusing every write
export const sharedCanvasServer: CanvasServer = {
  async getLinks(urls) {
    const links = new Map<string, LinkInfo>();
    await Promise.all(
      urls.map((url) =>
        getLink(url).then(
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
};
