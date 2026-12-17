'use client';

import { Center, SimpleGrid } from '@mantine/core';
import { normalizeTag } from '@semble/types';
import { BiCollection } from 'react-icons/bi';
import EmptyState from '@/components/contentDisplay/emptyState/EmptyState';
import InfiniteScroll from '@/components/contentDisplay/infiniteScroll/InfiniteScroll';
import { FollowSource } from '@/features/analytics/types';
import useTaggedItems from '@/features/tags/lib/queries/useTaggedItems';
import { useSettings } from '@/providers/settings';
import CollectionCard from '../../components/collectionCard/CollectionCard';
import PicksOf2026CreateButton from '../../components/picksOf2026CreateButton/PicksOf2026CreateButton';
import { PICKS_OF_2026_TAG } from '../../lib/picksOf2026';

export default function PicksOf2026CollectionsContainerContent() {
  const { settings } = useSettings();
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useTaggedItems({
      tag: normalizeTag(PICKS_OF_2026_TAG),
      itemType: 'collection',
    });

  // CollectionCard links by AT-URI, which an unpublished collection lacks
  const collections = data.pages
    .flatMap((page) => page.collections ?? [])
    .filter((collection) => collection.uri && collection.cardCount > 0);

  if (collections.length === 0 && !hasNextPage) {
    return (
      <Center py="xl">
        <EmptyState
          icon={BiCollection}
          message="No picks yet"
          description="Be the first to share the links that stuck with you."
          button={<PicksOf2026CreateButton label="Make yours" />}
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
      <SimpleGrid
        cols={
          settings.collectionView !== 'grid'
            ? { base: 1 }
            : { base: 1, sm: 2, lg: 3 }
        }
        spacing="xs"
      >
        {collections.map((collection) => (
          <CollectionCard
            key={collection.id}
            collection={collection}
            showAuthor
            followSource={FollowSource.EXPLORE}
          />
        ))}
      </SimpleGrid>
    </InfiniteScroll>
  );
}
