import { useQueries } from '@tanstack/react-query';
import { cardKeys } from '@/features/cards/lib/cardKeys';
import { getUrlMetadata } from '@/features/cards/lib/dal';
import type { RecapLink } from './buildRecap';

/** Titles and images for links, in the same order. Shares the app's cache. */
export default function useLinkPreviews(links: RecapLink[]) {
  return useQueries({
    queries: links.map((link) => ({
      queryKey: cardKeys.urlMetadata(link.url, {}),
      queryFn: () => getUrlMetadata({ url: link.url }),
      staleTime: Infinity,
    })),
  });
}
