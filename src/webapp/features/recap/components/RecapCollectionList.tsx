import { Badge, Group, SimpleGrid, Stack, Text } from '@mantine/core';
import CollectionCard from '@/features/collections/components/collectionCard/CollectionCard';
import type { GetCollectionPageResponse } from '@semble/types';
import {
  getRecapCollection,
  getRecapCollectionByAtUri,
} from '../lib/dal.server';

interface Row {
  /** Resolve by collection id... */
  collectionId?: string;
  /** ...or by author handle + record key (from a semble.so collection URL). */
  handle?: string;
  recordKey?: string;
  count: string | number;
  countLabel: string;
}

/**
 * Hydrates a recap collection list (bare collection ids or handle/rkey
 * pairs + counts) into CollectionCards. Unresolvable/deleted collections
 * are skipped rather than failing the section. With `limit`, rows hydrate
 * in batches just large enough to backfill failures, so e.g. the top 3
 * shown are the top 3 that resolve.
 */
export default async function RecapCollectionList({
  rows,
  limit,
}: {
  rows: Row[];
  limit?: number;
}) {
  const items: { row: Row; collection: GetCollectionPageResponse }[] = [];
  const pending = [...rows];
  const max = limit ?? rows.length;

  while (items.length < max && pending.length > 0) {
    const batch = pending.splice(0, max - items.length);
    const entries = await Promise.all(
      batch.map((row) =>
        (row.collectionId
          ? getRecapCollection(row.collectionId)
          : getRecapCollectionByAtUri(row.handle!, row.recordKey!)
        )
          .then((collection) => ({ row, collection }))
          .catch(() => null),
      ),
    );
    items.push(...entries.filter((entry) => entry !== null));
  }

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
        <li key={row.collectionId ?? `${row.handle}/${row.recordKey}`}>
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
