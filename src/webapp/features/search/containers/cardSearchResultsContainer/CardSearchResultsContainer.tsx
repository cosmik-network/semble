'use client';

import EmptyState from '@/components/contentDisplay/emptyState/EmptyState';
import { BiSearch } from 'react-icons/bi';
import useSemanticSearch from '../../lib/queries/useSemanticSearch';
import { UrlType } from '@semble/types';
import InfiniteScroll from '@/components/contentDisplay/infiniteScroll/InfiniteScroll';
import { Center, Grid, Group, Stack } from '@mantine/core';
import SimilarUrlCard from '@/features/semble/components/similarUrlCard/SimilarUrlCard';
import AnnotationCard from '@/features/cards/components/annotationCard/AnnotationCard';
import ErrorState from '@/components/contentDisplay/errorState/ErrorState';
import SearchQueryAlert from '../../components/searchQueryAlert/SearchQueryAlert';
import { SearchFilters } from '../../components/searchFilters/SearchFilters';
import { CardSaveSource } from '@/features/analytics/types';
import { usePathname, useSearchParams } from 'next/navigation';

interface Props {
  query: string;
  handle?: string;
  urlType?: UrlType;
}

export default function CardSearchResultsContainer(props: Props) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const cardType = searchParams.get('cardType') as 'URL' | 'ANNOTATION' | null;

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
    cardType: cardType ?? undefined,
  });

  const allResults = data?.pages.flatMap((page) => page.results ?? []) ?? [];

  return (
    <Stack gap="md">
      <Group gap={'xs'} justify="space-between" wrap="nowrap">
        <SearchQueryAlert
          query={props.query}
          handle={props.handle}
          count={allResults.length}
        />
        <SearchFilters.Root>
          <SearchFilters.ProfileFilter />
          <SearchFilters.UrlTypeFilter />
          <SearchFilters.CardTypeFilter />
          <SearchFilters.Actions />
        </SearchFilters.Root>
      </Group>

      {error ? (
        <ErrorState message="Could not load search results" />
      ) : !isPending && props.query && allResults.length === 0 ? (
        <Center py="xl">
          <EmptyState
            icon={BiSearch}
            message="No cards found"
            description="Try a different search term"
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
