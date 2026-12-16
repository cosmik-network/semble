import { ErrorBoundary } from 'react-error-boundary';
import { SimpleGrid, Stack, Text } from '@mantine/core';
import type { IconType } from 'react-icons';
import type { GetCollectionPageResponse } from '@semble/types';
import { TbStackPush, TbUsers } from 'react-icons/tb';
import CollectionCard from '@/features/collections/components/collectionCard/CollectionCard';
import { formatCount, getSubject } from '../../lib/recapText';
import type { RecapPartProps } from '../../lib/recapView';
import classes from './Overview.module.css';

function getCollectionLists(props: RecapPartProps) {
  const subject = getSubject(props.recap.profile, props.isOwner);
  return [
    {
      title: `${subject.possessive} most followed collections`,
      icon: TbUsers,
      items: props.recap.topCollections.map((item) => ({
        ...item,
        unit: item.count === 1 ? 'follower' : 'followers',
      })),
    },
    {
      title: `Collections ${subject.object} added cards to`,
      icon: TbStackPush,
      items: props.recap.contributedCollections.map((item) => ({
        ...item,
        unit: item.count === 1 ? 'card added' : 'cards added',
      })),
    },
  ].filter((list) => list.items.length > 0);
}

export function CollectionGrid(props: {
  list: {
    icon: IconType;
    items: {
      collection: GetCollectionPageResponse;
      count: number;
      unit: string;
    }[];
  };
}) {
  const Icon = props.list.icon;
  return (
    <SimpleGrid
      cols={{ base: 1, xs: 2, lg: 3 }}
      spacing="sm"
      component="ul"
      p={0}
      m={0}
      style={{ listStyle: 'none' }}
    >
      {props.list.items.map((item) => (
        <ErrorBoundary key={item.collection.id} fallback={null}>
          <li className={classes.attached}>
            <CollectionCard
              collection={item.collection}
              showAuthor
              hideActions
            />
            <div className={classes.strip}>
              <span className={classes.stripValue}>
                {formatCount(item.count)}
              </span>
              <Text
                span
                fz="sm"
                fw={500}
                c="dimmed"
                className={classes.stripUnit}
              >
                {item.unit}
              </Text>
              <Icon className={classes.stripIcon} aria-hidden />
            </div>
          </li>
        </ErrorBoundary>
      ))}
    </SimpleGrid>
  );
}

export default function Collections(props: RecapPartProps) {
  return (
    <Stack gap="2.5rem">
      {getCollectionLists(props).map((list) => (
        <Stack key={list.title} gap="sm">
          <Text component="h3" fw={500} fz="lg" c="dimmed" m={0} px={4}>
            {list.title}
          </Text>
          <div className={classes.tray}>
            <CollectionGrid list={list} />
          </div>
        </Stack>
      ))}
    </Stack>
  );
}
