'use client';

import CollectionCard from '@/features/collections/components/collectionCard/CollectionCard';
import { FollowSource } from '@/features/analytics/types';
import usePicksOf2026Collections from '@/features/collections/lib/queries/usePicksOf2026Collections';
import ExploreShelf from '../exploreShelf/ExploreShelf';
import ExploreScroller, {
  COLLECTION_TILE_WIDTH,
} from '../exploreScroller/ExploreScroller';
import { ExploreCollectionsListSkeleton } from '../exploreCollections/Skeleton.ExploreCollections';

const SHELF_SIZE = 10;

export default function ExplorePicksOf2026() {
  const { data, isPending, isError } = usePicksOf2026Collections();

  // Seasonal, so an empty or failed shelf is left out rather than explained
  if (isError || (!isPending && data.length === 0)) return null;

  return (
    <ExploreShelf section="picksOf2026">
      {isPending ? (
        <ExploreCollectionsListSkeleton />
      ) : (
        <ExploreScroller itemWidth={COLLECTION_TILE_WIDTH}>
          {data.slice(0, SHELF_SIZE).map((collection) => (
            <CollectionCard
              key={collection.id}
              collection={collection}
              showAuthor
              followSource={FollowSource.EXPLORE}
            />
          ))}
        </ExploreScroller>
      )}
    </ExploreShelf>
  );
}
