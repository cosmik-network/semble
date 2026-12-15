'use client';

import useAnnotationCollections from '@/features/collections/lib/queries/useAnnotationCollections';
import InfiniteScroll from '@/components/contentDisplay/infiniteScroll/InfiniteScroll';
import { SimpleGrid, Stack } from '@mantine/core';
import ErrorState from '@/components/contentDisplay/errorState/ErrorState';
import CollectionCard from '@/features/collections/components/collectionCard/CollectionCard';
import { FollowSource } from '@/features/analytics/types';
import EmptyState from '@/components/contentDisplay/emptyState/EmptyState';
import { BiCollection } from 'react-icons/bi';
import { useSettings } from '@/providers/settings';

interface Props {
  url: string;
  /** Exact text of the annotation's TextQuoteSelector */
  exact: string;
}

export default function AnnotationCollectionsContainer(props: Props) {
  const {
    data,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isPending,
  } = useAnnotationCollections({ url: props.url, exact: props.exact });

  const { settings } = useSettings();
  const allCollections =
    data?.pages.flatMap((page) => page.collections ?? []) ?? [];

  if (error) {
    return <ErrorState message="Could not load collections" />;
  }

  if (allCollections.length === 0) {
    return <EmptyState message="No collections" icon={BiCollection} />;
  }

  return (
    <Stack>
      <InfiniteScroll
        dataLength={allCollections.length}
        hasMore={!!hasNextPage}
        isInitialLoading={isPending}
        isLoading={isFetchingNextPage}
        loadMore={fetchNextPage}
      >
        <SimpleGrid
          cols={
            settings.collectionView !== 'grid'
              ? { base: 1 }
              : { base: 1, sm: 2, lg: 3 }
          }
          spacing="xs"
        >
          {allCollections.map((col) => (
            <CollectionCard
              key={col.uri}
              collection={col}
              showAuthor
              followSource={FollowSource.SEMBLE_PAGE}
              entryRef="semble_page"
            />
          ))}
        </SimpleGrid>
      </InfiniteScroll>
    </Stack>
  );
}
