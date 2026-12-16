'use client';

import { CollectionAccessType, type Collection } from '@/api-client';
import { getRecordKey } from '@/lib/utils/atproto';
import { getRelativeTime } from '@/lib/utils/time';
import { Card, Group, Stack, Text } from '@mantine/core';
import CollectionCardPreview from '../collectionCardPreview/CollectionCardPreview';
import { Suspense } from 'react';
import CollectionCardPreviewSkeleton from '../collectionCardPreview/Skeleton.CollectionCardPreview';
import { useSettings } from '@/providers/settings';
import CollectionCardDebugView from '../collectionCardDebugView/CollectionCardDebugView';
import Link from 'next/link';
import { isMarginUri, getMarginUrl } from '@/lib/utils/margin';
import MarginLogo from '@/components/MarginLogo';
import { LinkAvatar } from '@/components/link/MantineLink';
import CollectionCardActions from '../collectionCardActions/CollectionCardActions';
import { FollowSource } from '@/features/analytics/types';
import RichTextRenderer from '@/components/contentDisplay/richTextRenderer/RichTextRenderer';
import styles from './CollectionCard.module.css';
import { getCollectionHref } from '@/lib/utils/link';
import { EntrySource } from '@/features/analytics/pageVisit';

interface Props {
  size?: 'large' | 'compact' | 'list' | 'basic';
  showAuthor?: boolean;
  collection: Collection;
  /** Where the card is shown, reported with follow analytics. */
  followSource?: FollowSource;
  /** Forwarded to CollectionCardActions' follow button. */
  onFollowChange?: (isFollowing: boolean) => void;
  /** Where the card is listed, sent as the collection page's entry_source */
  entryRef?: EntrySource;
  /** Leaves out the follow button and the owner's menu. */
  hideActions?: boolean;
}

export default function CollectionCard(props: Props) {
  const { collection } = props;
  const rkey = getRecordKey(collection.uri!!);
  const time = getRelativeTime(collection.updatedAt);
  const accessType = collection.accessType;
  const { settings } = useSettings();
  const marginUrl = getMarginUrl(collection.uri, collection.author.handle);

  const href = getCollectionHref(collection.author.handle, rkey, {
    ref: props.entryRef,
  });

  return (
    <Card withBorder radius={'lg'} p={'sm'} className={styles.root} h={'100%'}>
      <Link href={href} className={styles.link} aria-label={collection.name} />
      <Stack justify="space-between" h="100%">
        <Stack gap={'xs'}>
          <Stack gap={0}>
            <Group gap={4} wrap="nowrap">
              <Text
                fw={500}
                lineClamp={1}
                c={
                  accessType === CollectionAccessType.OPEN ? 'green' : 'bright'
                }
              >
                {collection.name}
              </Text>
              {isMarginUri(collection.uri) && (
                <MarginLogo size={14} marginUrl={marginUrl} />
              )}
            </Group>
            {collection.description && (
              <RichTextRenderer
                text={collection.description}
                textProps={{ fz: 'sm', c: 'dimmed', lineClamp: 3 }}
              />
            )}
          </Stack>

          {settings.collectionView === 'grid' && (
            <Suspense fallback={<CollectionCardPreviewSkeleton />}>
              <CollectionCardPreview
                rkey={rkey}
                handle={props.collection.author.handle}
              />
            </Suspense>
          )}

          {settings.tinkerMode && (
            <CollectionCardDebugView collection={props.collection} />
          )}
        </Stack>

        <Group justify="space-between" gap={'xs'} wrap="nowrap">
          <Group gap={'xs'} wrap="nowrap" miw={0}>
            {props.showAuthor && (
              <LinkAvatar
                href={`/profile/${collection.author.handle}`}
                src={collection.author.avatarUrl?.replace(
                  'avatar',
                  'avatar_thumbnail',
                )}
                alt={`${collection.author.handle}'s avatar`}
                size={'sm'}
              />
            )}
            <Text c={'dimmed'} fz={'sm'} lineClamp={1}>
              {collection.cardCount}{' '}
              {collection.cardCount === 1 ? 'card' : 'cards'}
              {' · '}
              {time}
            </Text>
          </Group>
          {!props.hideActions && (
            <CollectionCardActions
              collection={collection}
              followSource={props.followSource}
              onFollowChange={props.onFollowChange}
            />
          )}
        </Group>
      </Stack>
    </Card>
  );
}
