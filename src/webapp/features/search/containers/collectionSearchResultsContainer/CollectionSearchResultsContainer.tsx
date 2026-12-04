'use client';

import EmptyState from '@/components/contentDisplay/emptyState/EmptyState';
import { BiSearch } from 'react-icons/bi';
import InfiniteScroll from '@/components/contentDisplay/infiniteScroll/InfiniteScroll';
import { Button, Center, Grid, Stack } from '@mantine/core';
import ErrorState from '@/components/contentDisplay/errorState/ErrorState';
import useSearchCollections from '@/features/collections/lib/queries/useSearchCollections';
import CollectionCard from '@/features/collections/components/collectionCard/CollectionCard';
import { FollowSource } from '@/features/analytics/types';
import SearchQueryAlert from '../../components/searchQueryAlert/SearchQueryAlert';
import useSearchFilterParams from '../../lib/useSearchFilterParams';
import { CollectionAccessType } from '@semble/types';

interface Props {
  query: string;
  handle?: string;
  accessType?: CollectionAccessType;
}

export default function CollectionSearchResultsContainer(props: Props) {
  const filters = useSearchFilterParams();
  const {
    data,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isPending,
  } = useSearchCollections({
    searchText: props.query,
    identifier: props.handle,
    accessType: props.accessType,
  });

  const allCollections =
    data?.pages.flatMap((page) => page.collections ?? []) ?? [];

  return (
    <Stack gap="md">
      {!props.query && <SearchQueryAlert query={props.query} />}

      {error ? (
        <ErrorState message="Could not load search results" />
      ) : !isPending && props.query && allCollections.length === 0 ? (
        <Center py="xl">
          <EmptyState
            icon={BiSearch}
            message={`No collections match “${props.query}”`}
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
          dataLength={allCollections.length}
          hasMore={!!hasNextPage}
          isInitialLoading={isPending}
          isLoading={isFetchingNextPage}
          loadMore={fetchNextPage}
        >
          <Grid gap="xs">
            {allCollections.map((collection) => (
              <Grid.Col key={collection.id} span={12}>
                <CollectionCard
                  collection={collection}
                  showAuthor
                  followSource={FollowSource.SEARCH_RESULTS}
                  entryRef="search"
                />
              </Grid.Col>
            ))}
          </Grid>
        </InfiniteScroll>
      )}
    </Stack>
  );
}
