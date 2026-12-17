import { Stack, Text } from '@mantine/core';
import type { IconType } from 'react-icons';
import type { GetCollectionPageResponse } from '@semble/types';
import {
  getRecapCollection,
  getRecapCollectionByAtUri,
  requirePublished,
} from '../../lib/dal.server';
import { hydrateTop, UnavailableError } from '../../lib/hydrateTop';
import { isExcludedDid } from '../../lib/networkRecapData';
import { CollectionGrid } from '../overview/Collections';
import overview from '../overview/Overview.module.css';

const ITEMS = 3;

export interface CollectionList {
  title: string;
  icon: IconType;
  unit: [one: string, many: string];
  /** By id, or by author handle and record key */
  rows: {
    collectionId?: string;
    handle?: string;
    recordKey?: string;
    count: number;
  }[];
}

export interface LoadedCollectionList extends Omit<CollectionList, 'rows'> {
  items: { collection: GetCollectionPageResponse; count: number }[];
}

/** Each list's top collections that still exist; lists left with none are dropped */
export async function loadCollectionLists(
  lists: CollectionList[],
): Promise<LoadedCollectionList[]> {
  const loaded = await Promise.all(
    lists.map(async ({ rows, ...list }) => ({
      ...list,
      items: (
        await hydrateTop(
          rows,
          async (row) => {
            const collection = requirePublished(
              await (row.collectionId
                ? getRecapCollection(row.collectionId)
                : getRecapCollectionByAtUri(row.handle!, row.recordKey!)),
            );
            if (isExcludedDid(collection.author.id)) {
              throw new UnavailableError('Excluded author');
            }
            return collection;
          },
          ITEMS,
        )
      ).map(({ row, item }) => ({ collection: item, count: row.count })),
    })),
  );
  return loaded.filter((list) => list.items.length > 0);
}

export default function CollectionLists(props: {
  lists: LoadedCollectionList[];
}) {
  return (
    <Stack gap="2.5rem">
      {props.lists.map((list) => (
        <Stack key={list.title} gap="sm">
          <Text component="h3" fw={500} fz="lg" c="dimmed" m={0} px={4}>
            {list.title}
          </Text>
          <div className={overview.tray}>
            <CollectionGrid
              list={{
                icon: list.icon,
                items: list.items.map((item) => ({
                  ...item,
                  unit: list.unit[item.count === 1 ? 0 : 1],
                })),
              }}
            />
          </div>
        </Stack>
      ))}
    </Stack>
  );
}
