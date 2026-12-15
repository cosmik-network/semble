import { ErrorBoundary } from 'react-error-boundary';
import { SimpleGrid, Stack, Text } from '@mantine/core';
import type { GetCollectionPageResponse } from '@semble/types';
import CollectionCard from '@/features/collections/components/collectionCard/CollectionCard';
import { formatCount } from '../lib/recapText';

interface Props {
  items: {
    collection: GetCollectionPageResponse;
    count: number;
    countLabel: string;
  }[];
}

export default function RecapCollectionGrid(props: Props) {
  if (props.items.length === 0) {
    return <Text c="dimmed">Nothing here yet.</Text>;
  }

  return (
    <SimpleGrid
      cols={{ base: 1, xs: 2, lg: 3 }}
      spacing="sm"
      component="ul"
      p={0}
      m={0}
      style={{ listStyle: 'none' }}
    >
      {props.items.map((item) => (
        <ErrorBoundary key={item.collection.id} fallback={null}>
          <li>
            <Stack gap={4} h="100%">
              <Text fz="sm" fw={600} c="bright">
                {formatCount(item.count)} {item.countLabel}
              </Text>
              <CollectionCard collection={item.collection} showAuthor />
            </Stack>
          </li>
        </ErrorBoundary>
      ))}
    </SimpleGrid>
  );
}
