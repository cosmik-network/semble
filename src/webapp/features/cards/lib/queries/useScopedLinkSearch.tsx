import { useInfiniteQuery } from '@tanstack/react-query';
import { type AnnotationCard, isUrlCard } from '@semble/types';
import { searchUrls } from '@/features/connections/lib/dal';
import type { SearchScope } from '@/features/search/lib/searchScope';
import { cardKeys } from '../cardKeys';
import { getMyUrlCards } from '../dal';

const RESULTS = 8;

export interface LinkResult {
  url: string;
  title?: string;
  imageUrl?: string;
  // Unknown when the search doesn't say
  inLibrary?: boolean;
  // Listed as one of the viewer's recent cards rather than matching a query
  isRecent: boolean;
}

export interface AnnotationResult {
  annotation: AnnotationCard;
  inLibrary?: boolean;
  isRecent: boolean;
}

interface LinkPage {
  links: LinkResult[];
  annotations: AnnotationResult[];
  nextPage?: number;
}

export type LinkSearchCardType = 'URL' | 'ANNOTATION' | 'ALL';

// Links in the viewer's library, recent first until there's a query, or
// links anyone on Semble has saved that match it
export default function useScopedLinkSearch(
  scope: SearchScope,
  query: string,
  enabled: boolean,
  cardType: LinkSearchCardType = 'URL',
) {
  const search = useInfiniteQuery({
    queryKey: cardKeys.linkSearch(scope, query, cardType),
    initialPageParam: 1,
    queryFn: async ({ pageParam }): Promise<LinkPage> => {
      if (scope === 'mine') {
        const { cards, pagination } = await getMyUrlCards({
          page: pageParam,
          limit: RESULTS,
          searchText: query || undefined,
          cardTypes:
            cardType === 'ALL'
              ? ['URL', 'ANNOTATION']
              : cardType === 'ANNOTATION'
                ? ['ANNOTATION']
                : undefined,
        });
        return {
          links: cards.filter(isUrlCard).map((card) => ({
            url: card.url,
            title: card.cardContent.title,
            imageUrl: card.cardContent.imageUrl,
            inLibrary: true,
            isRecent: !query,
          })),
          annotations:
            cardType !== 'URL'
              ? cards
                  .filter(
                    (card): card is AnnotationCard =>
                      card.type === 'ANNOTATION',
                  )
                  .map((annotation) => ({
                    annotation,
                    inLibrary: true,
                    isRecent: !query,
                  }))
              : [],
          nextPage: pagination.hasMore ? pageParam + 1 : undefined,
        };
      }
      if (!query) return { links: [], annotations: [] };
      const { results, pagination } = await searchUrls({
        searchQuery: query,
        page: pageParam,
        limit: RESULTS,
        cardType,
      });
      return {
        links: results.flatMap((link) =>
          link.cardType === 'URL'
            ? [
                {
                  url: link.url,
                  title: link.metadata.title,
                  imageUrl: link.metadata.imageUrl,
                  inLibrary: link.urlInLibrary,
                  isRecent: false,
                },
              ]
            : [],
        ),
        // A hit is the latest card for the passage, not necessarily the viewer's
        annotations: results.flatMap((hit) =>
          hit.cardType === 'ANNOTATION'
            ? [{ annotation: hit as AnnotationCard, isRecent: false }]
            : [],
        ),
        nextPage: pagination.hasMore ? pageParam + 1 : undefined,
      };
    },
    getNextPageParam: (lastPage) => lastPage.nextPage,
    enabled,
    meta: { searchScope: scope, cardType },
    // Only while typing, so one filter's results never show under another
    placeholderData: (previous, previousQuery) =>
      previousQuery?.meta?.searchScope === scope &&
      previousQuery.meta.cardType === cardType
        ? previous
        : undefined,
  });

  // A link can be on two pages if the list shifts between fetches
  const seen = new Set<string>();
  const data = search.data?.pages
    .flatMap((page) => page.links)
    .filter((link) => !seen.has(link.url) && !!seen.add(link.url));
  const seenAnnotations = new Set<string>();
  const annotations = search.data?.pages
    .flatMap((page) => page.annotations)
    .filter(
      (result) =>
        !seenAnnotations.has(result.annotation.id) &&
        !!seenAnnotations.add(result.annotation.id),
    );

  return { ...search, data, annotations };
}
