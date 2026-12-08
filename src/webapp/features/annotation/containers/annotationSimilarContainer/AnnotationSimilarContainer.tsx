'use client';

import useSemanticSearch from '@/features/search/lib/queries/useSemanticSearch';
import InfiniteScroll from '@/components/contentDisplay/infiniteScroll/InfiniteScroll';
import { Grid, Group, Stack } from '@mantine/core';
import ErrorState from '@/components/contentDisplay/errorState/ErrorState';
import EmptyState from '@/components/contentDisplay/emptyState/EmptyState';
import { BiLink } from 'react-icons/bi';
import SimilarUrlCard from '@/features/semble/components/similarUrlCard/SimilarUrlCard';
import AnnotationCard from '@/features/cards/components/annotationCard/AnnotationCard';
import { CardFilters } from '@/features/cards/components/cardFilters/CardFilters';
import { CardSaveSource } from '@/features/analytics/types';
import { usePathname, useSearchParams } from 'next/navigation';
import { UrlType } from '@semble/types';

interface Props {
  /** The passage text — the semantic similarity query */
  exact: string;
  /** The passage's content ID, excluded from its own results */
  cid: string;
}

/**
 * Similar cards for an annotation: semantic search over the passage text,
 * where the URL semble page's equivalent tab searches for URLs similar to
 * the page.
 */
export default function AnnotationSimilarContainer(props: Props) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const selectedUrlType = searchParams.get('type') as UrlType;
  const annotationOnly = searchParams.get('cardType') === 'ANNOTATION';

  const {
    data,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isPending,
  } = useSemanticSearch({
    query: props.exact,
    urlType: selectedUrlType ?? undefined,
    // Without an explicit URL filter the server mixes in annotation hits that
    // the grid drops, leaving short or empty pages
    cardType: annotationOnly ? 'ANNOTATION' : 'URL',
  });

  const allSimilarUrls =
    data?.pages.flatMap((page) =>
      (page.results ?? []).filter(
        (result): result is Extract<typeof result, { cardType: 'URL' }> =>
          result.cardType === 'URL',
      ),
    ) ?? [];
  const allSimilarAnnotations =
    data?.pages.flatMap((page) =>
      (page.results ?? []).filter(
        (
          result,
        ): result is Extract<typeof result, { cardType: 'ANNOTATION' }> =>
          result.cardType === 'ANNOTATION' && result.cid !== props.cid,
      ),
    ) ?? [];

  const shownItems = annotationOnly ? allSimilarAnnotations : allSimilarUrls;

  const analyticsContext = (index: number) => ({
    saveSource: CardSaveSource.SIMILAR_CARDS,
    activeFilters: { urlType: selectedUrlType },
    pagePath: pathname,
    listPosition: index + 1,
  });

  return (
    <Stack gap={'xs'} align="center">
      <Group justify="space-between" w={'100%'} maw={600}>
        <CardFilters.Root>
          <CardFilters.TypeFilter />
          <CardFilters.ViewToggle />
        </CardFilters.Root>
      </Group>
      {error ? (
        <ErrorState message="Could not load similar cards" />
      ) : (
        <InfiniteScroll
          dataLength={shownItems.length}
          hasMore={!!hasNextPage}
          isInitialLoading={isPending}
          isLoading={isFetchingNextPage}
          loadMore={fetchNextPage}
        >
          {shownItems.length === 0 ? (
            <EmptyState
              message={`No similar ${annotationOnly ? 'annotation' : `${selectedUrlType ? `${selectedUrlType} ` : ''}cards`} found`}
              icon={BiLink}
            />
          ) : (
            <Grid gap="sm" mx={'auto'} maw={600} w={'100%'}>
              {shownItems.map((item, index) => (
                <Grid.Col
                  key={item.cardType === 'ANNOTATION' ? item.id : item.url}
                  data-analytics-position={index + 1}
                  data-analytics-url-type={selectedUrlType ?? undefined}
                  span={12}
                  style={{
                    contentVisibility: 'auto',
                    containIntrinsicSize: 'auto 300px',
                  }}
                >
                  {item.cardType === 'ANNOTATION' ? (
                    <AnnotationCard
                      annotation={item}
                      linkToAnnotation
                      showAuthor
                      showActions
                      analyticsContext={analyticsContext(index)}
                    />
                  ) : (
                    <SimilarUrlCard
                      urlView={item}
                      analyticsContext={analyticsContext(index)}
                    />
                  )}
                </Grid.Col>
              ))}
            </Grid>
          )}
        </InfiniteScroll>
      )}
    </Stack>
  );
}
