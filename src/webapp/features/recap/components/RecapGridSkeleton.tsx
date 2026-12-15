import { SimpleGrid } from '@mantine/core';
import CollectionCardSkeleton from '@/features/collections/components/collectionCard/Skeleton.CollectionCard';
import ProfileCardSkeleton from '@/features/profile/components/profileCard/Skeleton.ProfileCard';

interface Props {
  of: 'people' | 'collections';
  count: number;
}

/** Holds the place of a user or collection grid while it loads. */
export default function RecapGridSkeleton(props: Props) {
  const Card =
    props.of === 'people' ? ProfileCardSkeleton : CollectionCardSkeleton;

  return (
    <SimpleGrid cols={{ base: 1, xs: 2, lg: 3 }} spacing="sm">
      {Array.from({ length: props.count }, (_, index) => (
        <Card key={index} />
      ))}
    </SimpleGrid>
  );
}
