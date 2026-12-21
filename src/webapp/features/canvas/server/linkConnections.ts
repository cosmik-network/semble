import type {
  ConnectionEndpointView,
  ConnectionType,
  ConnectionWithEndpointsAndCurator,
  User,
} from '@semble/types';
import { getConnectionsForUrl } from '@/features/connections/lib/dal';
import { getAnnotationPageUrl } from '@/lib/utils/link';
import type { LinkConnection } from './canvasServer';

// Only what the board shows, as it's kept in the board's document
export const shownUser = (user: User): User => ({
  id: user.id,
  name: user.name,
  handle: user.handle,
  avatarUrl: user.avatarUrl,
});

// An annotation end is named by its page on Semble, with its source page kept
// for where to draw it while it isn't on the board
function endOf(endpoint: ConnectionEndpointView) {
  return endpoint.type === 'URL'
    ? { url: endpoint.url, page: undefined }
    : { url: getAnnotationPageUrl(endpoint.card.cid), page: endpoint.card.url };
}

export function toLinkConnection(
  item: ConnectionWithEndpointsAndCurator,
): LinkConnection {
  const source = endOf(item.source);
  const target = endOf(item.target);
  return {
    id: item.connection.id,
    type: (item.connection.type as ConnectionType | undefined) ?? null,
    sourceUrl: source.url,
    targetUrl: target.url,
    sourcePage: source.page,
    targetPage: target.page,
    curatorId: item.connection.curator.id,
    note: item.connection.note
      ? { text: item.connection.note, author: item.connection.curator }
      : null,
  };
}

const PAGE_SIZE = 100;

async function fetchAll(url: string, anchorType?: 'ANNOTATION') {
  const items: ConnectionWithEndpointsAndCurator[] = [];
  for (let page = 1; ; page++) {
    const response = await getConnectionsForUrl({
      url,
      anchorType,
      direction: 'both',
      page,
      limit: PAGE_SIZE,
    });
    items.push(...response.connections);
    if (!response.pagination.hasMore) return items;
  }
}

// The card still shows if its connections or note don't load
export async function orNull<T>(load: Promise<T>) {
  try {
    return await load;
  } catch (error) {
    console.warn(error);
    return null;
  }
}

// A link's connections, its annotations' included
export const linkConnections = (url: string) =>
  orNull(fetchAll(url).then((items) => items.map(toLinkConnection)));

// Annotations from one page fetched together share the page's list
const annotationListsInFlight = new Map<
  string,
  Promise<ConnectionWithEndpointsAndCurator[]>
>();

function annotationList(sourceUrl: string) {
  let list = annotationListsInFlight.get(sourceUrl);
  if (!list) {
    list = fetchAll(sourceUrl, 'ANNOTATION').finally(() =>
      annotationListsInFlight.delete(sourceUrl),
    );
    annotationListsInFlight.set(sourceUrl, list);
  }
  return list;
}

// An annotation's connections, listed by its page and kept in the direction
// they were made
export const annotationConnections = (sourceUrl: string, cid: string) =>
  orNull(
    annotationList(sourceUrl).then((items) =>
      items
        .filter((item) =>
          [item.source, item.target].some(
            (end) => end.type === 'CARD' && end.card.cid === cid,
          ),
        )
        .map(toLinkConnection),
    ),
  );
