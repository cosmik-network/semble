'use client';

import { Button, Center, Stack } from '@mantine/core';
import { BiHash } from 'react-icons/bi';
import EmptyState from '@/components/contentDisplay/emptyState/EmptyState';
import InfiniteScroll from '@/components/contentDisplay/infiniteScroll/InfiniteScroll';
import CollectionCard from '@/features/collections/components/collectionCard/CollectionCard';
import useTaggedItems from '../../lib/queries/useTaggedItems';
import useTagFilterParams from '../../lib/useTagFilterParams';

interface Props {
  tag: string;
  handleOrDid?: string;
}

export default function TaggedCollectionsContainerContent(props: Props) {
  const filters = useTagFilterParams();
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useTaggedItems({
      tag: props.tag,
      itemType: 'collection',
      user: props.handleOrDid,
    });

  // CollectionCard links by AT-URI, which an unpublished collection lacks.
  const collections = data.pages
    .flatMap((page) => page.collections ?? [])
    .filter((collection) => collection.uri);

  if (collections.length === 0) {
    return (
      <Center py="xl">
        <EmptyState
          icon={BiHash}
          message={`No collections tagged #${props.tag} here`}
          description={
            props.handleOrDid ? 'Try removing a filter.' : 'Try another tab.'
          }
          button={
            props.handleOrDid ? (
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
    );
  }

  return (
    <InfiniteScroll
      dataLength={collections.length}
      hasMore={!!hasNextPage}
      isInitialLoading={false}
      isLoading={isFetchingNextPage}
      loadMore={fetchNextPage}
    >
      <Stack gap="xs">
        {collections.map((collection) => (
          <CollectionCard
            key={collection.id}
            collection={collection}
            showAuthor
          />
        ))}
      </Stack>
    </InfiniteScroll>
  );
}
