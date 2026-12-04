'use client';

import EmptyState from '@/components/contentDisplay/emptyState/EmptyState';
import { BiSearch } from 'react-icons/bi';
import useSemanticSearch from '../../lib/queries/useSemanticSearch';
import { UrlType } from '@semble/types';
import InfiniteScroll from '@/components/contentDisplay/infiniteScroll/InfiniteScroll';
import { Button, Center, Grid, Stack } from '@mantine/core';
import SimilarUrlCard from '@/features/semble/components/similarUrlCard/SimilarUrlCard';
import AnnotationCard from '@/features/cards/components/annotationCard/AnnotationCard';
import ErrorState from '@/components/contentDisplay/errorState/ErrorState';
import SearchQueryAlert from '../../components/searchQueryAlert/SearchQueryAlert';
import useSearchFilterParams, {
  type CardTypeFilter,
} from '../../lib/useSearchFilterParams';
import { CardSaveSource } from '@/features/analytics/types';
import { usePathname } from 'next/navigation';

interface Props {
  query: string;
  handle?: string;
  urlType?: UrlType;
  cardType?: CardTypeFilter;
}

export default function CardSearchResultsContainer(props: Props) {
  const pathname = usePathname();
  const filters = useSearchFilterParams();

  const {
    data,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isPending,
  } = useSemanticSearch({
    query: props.query,
    userId: props.handle,
    urlType: props.urlType,
    cardType: props.cardType,
  });

  const allResults = data?.pages.flatMap((page) => page.results ?? []) ?? [];

  return (
    <Stack gap="md">
      {!props.query && <SearchQueryAlert query={props.query} />}

      {error ? (
        <ErrorState message="Could not load search results" />
      ) : !isPending && props.query && allResults.length === 0 ? (
        <Center py="xl">
          <EmptyState
            icon={BiSearch}
            message={`No cards match “${props.query}”`}
            description={
              filters.hasFilters
                ? 'Try removing a filter.'
                : 'Check the spelling or try different words.'
            }
            button={
              filters.hasFilters ? (
                <Button
                  variant="light"
                  color="red"
                  onClick={filters.clearFilters}
                >
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        </Center>
      ) : (
        <InfiniteScroll
          dataLength={allResults.length}
          hasMore={!!hasNextPage}
          isInitialLoading={isPending}
          isLoading={isFetchingNextPage}
          loadMore={fetchNextPage}
        >
          <Grid gap="xs">
            {allResults.map((result) =>
              result.cardType === 'ANNOTATION' ? (
                <Grid.Col key={result.id} span={12}>
                  <AnnotationCard
                    annotation={result}
                    linkToAnnotation
                    showAuthor
                    showActions
                    analyticsContext={{
                      saveSource: CardSaveSource.SEARCH_RESULTS,
                      activeFilters: {
                        searchQuery: props.query,
                        profileFilter: props.handle,
                        urlType: props.urlType,
                      },
                      pagePath: pathname,
                    }}
                  />
                </Grid.Col>
              ) : (
                <Grid.Col key={result.url} span={12}>
                  <SimilarUrlCard
                    urlView={result}
                    analyticsContext={{
                      saveSource: CardSaveSource.SEARCH_RESULTS,
                      activeFilters: {
                        searchQuery: props.query,
                        profileFilter: props.handle,
                        urlType: props.urlType,
                      },
                      pagePath: pathname,
                    }}
                  />
                </Grid.Col>
              ),
            )}
          </Grid>
        </InfiniteScroll>
      )}
    </Stack>
  );
}
