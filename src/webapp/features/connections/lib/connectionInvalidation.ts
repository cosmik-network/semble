import type { QueryClient } from '@tanstack/react-query';
import type {
  DeleteConnectionRequest,
  UpdateConnectionRequest,
} from '@semble/types';
import {
  invalidateChangedLinks,
  isCanvasLinkQuery,
} from '@/features/canvas/lib/linkChanges';
import { getAnnotationPageUrl } from '@/lib/utils/link';
import { cardKeys } from '@/features/cards/lib/cardKeys';
import { collectionKeys } from '@/features/collections/lib/collectionKeys';
import { feedKeys } from '@/features/feeds/lib/feedKeys';
import { profileKeys } from '@/features/profile/lib/profileKeys';
import { tagKeys } from '@/features/tags/lib/tagKeys';
import { connectionKeys } from './connectionKeys';
import { ConnectionEndpoint, endpointUrl } from './connectionEndpoint';

function invalidateUrlMetadataWithStats(queryClient: QueryClient) {
  queryClient.invalidateQueries({
    predicate: (query): boolean => {
      const key = query.queryKey as unknown[];
      return !!(
        key[0] === 'cards' &&
        key[1] === 'metadata' &&
        key[3] &&
        typeof key[3] === 'object' &&
        'includeStats' in key[3] &&
        key[3].includeStats === true
      );
    },
  });
}

// Canvas boards draw connections as arrows, here and in other tabs
function invalidateCanvasConnection(
  queryClient: QueryClient,
  connectionId: string,
) {
  invalidateChangedLinks(queryClient, { connectionIds: [connectionId] });
}

// Shared by the webapp's mutations and the canvas, which calls the server
// itself. CARD endpoints carry no URL, so the URL-keyed invalidations below
// are skipped for them — the blanket invalidations above still fire.
export function invalidateAfterConnectionCreated(
  queryClient: QueryClient,
  variables: {
    source: ConnectionEndpoint;
    target: ConnectionEndpoint;
    annotationCids?: string[];
  },
) {
  const sourceUrl = endpointUrl(variables.source);
  const targetUrl = endpointUrl(variables.target);
  const urls = [sourceUrl, targetUrl].filter(
    (url): url is string => url !== undefined,
  );

  // Invalidate all connection queries
  queryClient.invalidateQueries({ queryKey: connectionKeys.all() });
  // Invalidate all feed queries so the new connection appears in feeds
  queryClient.invalidateQueries({ queryKey: feedKeys.all() });
  // Invalidate all card queries so connection count updates everywhere,
  // except canvas links, where only the two ends change
  queryClient.invalidateQueries({
    queryKey: cardKeys.all(),
    predicate: (query) => !isCanvasLinkQuery(query),
  });
  // Canvas boards draw it as an arrow, here and in other tabs
  const canvasUrls = [
    ...urls,
    ...(variables.annotationCids ?? []).map((cid) => getAnnotationPageUrl(cid)),
  ];
  if (canvasUrls.length > 0) {
    invalidateChangedLinks(queryClient, { urls: canvasUrls });
  }
  // Invalidate all collection queries so connection count updates in collection views
  queryClient.invalidateQueries({ queryKey: collectionKeys.all() });
  // Invalidate tag queries so tags typed in the connection note appear in autocomplete
  queryClient.invalidateQueries({ queryKey: tagKeys.all() });

  // Invalidate forward connections for source URL
  if (sourceUrl) {
    queryClient.invalidateQueries({
      queryKey: connectionKeys.forwardForUrl(sourceUrl),
    });
  }

  // Invalidate backward connections for target URL
  if (targetUrl) {
    queryClient.invalidateQueries({
      queryKey: connectionKeys.backwardForUrl(targetUrl),
    });
  }

  // Invalidate all profile queries with stats to update connectionCount in ProfileTabs
  queryClient.invalidateQueries({
    queryKey: profileKeys.all(),
  });

  // Invalidate URL metadata with stats for both source and target URLs to update tab counts
  for (const url of urls) {
    queryClient.invalidateQueries({
      queryKey: cardKeys.urlMetadata(url, {
        includeStats: true,
      }),
    });
  }
}

export function invalidateAfterConnectionDeleted(
  queryClient: QueryClient,
  request: DeleteConnectionRequest,
) {
  // Invalidate all connection queries to ensure deletions are reflected everywhere
  queryClient.invalidateQueries({ queryKey: connectionKeys.all() });
  // Invalidate all feed queries to remove deleted connection items from feeds
  queryClient.invalidateQueries({ queryKey: feedKeys.all() });
  // Invalidate all profile queries with stats to update connectionCount in ProfileTabs
  queryClient.invalidateQueries({ queryKey: profileKeys.all() });
  queryClient.invalidateQueries({ queryKey: tagKeys.all() });
  // Every card in a list holds its own connection count; this is the one
  // mutation here that doesn't invalidate cardKeys.all(), so clear them
  // explicitly.
  queryClient.invalidateQueries({ queryKey: cardKeys.urlStatuses() });
  invalidateCanvasConnection(queryClient, request.connectionId);
  // Invalidate all URL metadata queries with stats to update tab counts
  invalidateUrlMetadataWithStats(queryClient);
}

export function invalidateAfterConnectionUpdated(
  queryClient: QueryClient,
  request: UpdateConnectionRequest,
) {
  // Invalidate all connection queries to ensure updates appear everywhere
  queryClient.invalidateQueries({ queryKey: connectionKeys.all() });
  // Invalidate all feed queries to update connection items in feeds
  queryClient.invalidateQueries({ queryKey: feedKeys.all() });
  // Invalidate tag queries so tags typed in the connection note appear in autocomplete
  queryClient.invalidateQueries({ queryKey: tagKeys.all() });
  invalidateCanvasConnection(queryClient, request.connectionId);
  // Invalidate all URL metadata queries with stats to update tab counts
  invalidateUrlMetadataWithStats(queryClient);
}
