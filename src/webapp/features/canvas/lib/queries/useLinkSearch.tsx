import { useInfiniteQuery } from '@tanstack/react-query';
import { linkSearchQuery, type SearchScope } from '../../server/canvasServer';
import { useCanvasServer } from '../canvasServerContext';

export default function useLinkSearch(
  scope: SearchScope,
  query: string,
  enabled: boolean,
) {
  const server = useCanvasServer();
  const search = useInfiniteQuery({
    ...linkSearchQuery(server, scope, query),
    enabled,
  });
  // A card can be on two pages if the list shifts between fetches
  const seen = new Set<string>();
  const data = search.data?.pages
    .flatMap((page) => page.results)
    .filter((result) => !seen.has(result.url) && !!seen.add(result.url));
  return { ...search, data };
}
