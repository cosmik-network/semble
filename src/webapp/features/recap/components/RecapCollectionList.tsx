import { Badge, Group, SimpleGrid, Stack, Text } from '@mantine/core';
import CollectionCard from '@/features/collections/components/collectionCard/CollectionCard';
import { getRecapCollection } from '../lib/dal.server';

interface Row {
  collectionId: string;
  count: string | number;
  countLabel: string;
}

/**
 * Hydrates a recap collection list (bare collection ids + counts) into
 * CollectionCards. Unresolvable/deleted collections are skipped rather than
 * failing the section.
 */
export default async function RecapCollectionList(props: { rows: Row[] }) {
  const entries = await Promise.all(
    props.rows.map((row) =>
      getRecapCollection(row.collectionId)
        .then((collection) => ({ row, collection }))
        .catch(() => null),
    ),
  );

  const items = entries.filter((entry) => entry !== null);

  if (items.length === 0) {
    return <Text c="dimmed">Nothing here yet.</Text>;
  }

  return (
    <SimpleGrid
      cols={{ base: 1, xs: 2, lg: 3 }}
      spacing="sm"
      component="ul"
      style={{ listStyle: 'none' }}
    >
      {items.map(({ row, collection }) => (
        <li key={row.collectionId}>
          <Stack gap={4} h="100%">
            <Group justify="flex-end">
              <Badge variant="light" color="green" radius="md">
                {row.count} {row.countLabel}
              </Badge>
            </Group>
            <CollectionCard collection={collection} showAuthor />
          </Stack>
        </li>
      ))}
    </SimpleGrid>
  );
}
