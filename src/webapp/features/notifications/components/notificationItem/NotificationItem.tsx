import type {
  NotificationItem as NotificationItemType,
  CardCollectionNotificationItem,
  MentionNotificationItem,
} from '@/api-client';
import { NotificationType } from '@/api-client';
import { Stack, Indicator, Group, Scroller, Box, Button } from '@mantine/core';
import { useState } from 'react';
import UrlCard from '@/features/cards/components/urlCard/UrlCard';
import AnnotationCard from '@/features/cards/components/annotationCard/AnnotationCard';
import CollectionCard from '@/features/collections/components/collectionCard/CollectionCard';
import { FollowSource } from '@/features/analytics/types';
import NotificationActivityStatus from '../notificationActivityStatus/NotificationActivityStatus';
import ConnectionCard from '@/features/connections/components/connectionCard/ConnectionCard';
import FollowButton from '@/features/follows/components/followButton/FollowButton';
import { CardSaveAnalyticsContext } from '@/features/analytics/types';
import { classifyNotification } from '../../lib/utils';

interface Props {
  item: NotificationItemType;
  analyticsContext?: CardSaveAnalyticsContext;
}

export default function NotificationItem(props: Props) {
  const notification = classifyNotification(props.item);
  const [annotationsExpanded, setAnnotationsExpanded] = useState(false);

  // Mention notification - render the mentioning note/connection/collection
  if (notification.kind === 'mention') {
    const item = notification.item;
    return (
      <Indicator
        disabled={item.read}
        color="tangerine"
        size={8}
        offset={3}
        position="top-start"
      >
        <Stack gap={'xs'} align="stretch" h={'100%'}>
          <NotificationActivityStatus
            user={item.user}
            createdAt={item.createdAt}
            type={item.type}
            mentionSource={item.mentionSource}
            note={
              item.mentionSource === 'CONNECTION'
                ? item.connection?.connection.note
                : undefined
            }
            iconColor="blue"
          />
          {(item.mentionSource === 'NOTE' ||
            item.mentionSource === 'ANNOTATION') &&
            item.card && (
              <NotificationCardPreview
                card={item.card}
                authorHandle={item.user.handle}
                analyticsContext={props.analyticsContext}
              />
            )}
          {item.mentionSource === 'CONNECTION' && item.connection && (
            <ConnectionCard connection={item.connection} />
          )}
          {item.mentionSource === 'COLLECTION' && item.mentionCollection && (
            <Box miw={'100%'} w={'100%'}>
              <CollectionCard
                collection={item.mentionCollection}
                size="compact"
              />
            </Box>
          )}
        </Stack>
      </Indicator>
    );
  }

  // Connection notification - render similar to feed item
  if (notification.kind === 'connection') {
    return (
      <Indicator
        disabled={notification.item.read}
        color="tangerine"
        size={8}
        offset={3}
        position="top-start"
      >
        <Stack gap={'xs'} align="stretch" h={'100%'}>
          <NotificationActivityStatus
            user={notification.item.user}
            createdAt={notification.item.createdAt}
            type={notification.item.type}
            note={notification.item.connection.connection.note}
            iconColor="green"
          />
          <ConnectionCard connection={notification.item.connection} />
        </Stack>
      </Indicator>
    );
  }

  // Follow notification
  if (notification.kind === 'follow') {
    return (
      <Indicator
        disabled={notification.item.read}
        color="tangerine"
        size={8}
        offset={3}
        position="top-start"
      >
        <Stack gap={'xs'} align="stretch" h={'100%'}>
          <NotificationActivityStatus
            user={notification.item.user}
            collections={notification.item.collections}
            createdAt={notification.item.createdAt}
            type={notification.item.type}
            iconColor="gray"
            followButton={
              notification.item.type === NotificationType.USER_FOLLOWED_YOU ? (
                <FollowButton
                  targetId={notification.item.user.id}
                  targetType="USER"
                  initialIsFollowing={notification.item.user.isFollowing}
                  followSource={FollowSource.NOTIFICATIONS}
                />
              ) : undefined
            }
          />
          {notification.item.type ===
            NotificationType.USER_FOLLOWED_YOUR_COLLECTION &&
            notification.item.collections &&
            notification.item.collections.length > 0 &&
            (notification.item.collections.length === 1 ? (
              <Box miw={'100%'} w={'100%'}>
                <CollectionCard
                  collection={notification.item.collections[0]}
                  size="compact"
                  followSource={FollowSource.NOTIFICATIONS}
                />
              </Box>
            ) : (
              <Scroller>
                <Group gap="xs" wrap="nowrap">
                  {notification.item.collections.map((collection) => (
                    <Box key={collection.id} miw={'100%'} w={'100%'}>
                      <CollectionCard
                        collection={collection}
                        size="compact"
                        followSource={FollowSource.NOTIFICATIONS}
                      />
                    </Box>
                  ))}
                </Group>
              </Scroller>
            ))}
        </Stack>
      </Indicator>
    );
  }

  // Card/collection notification
  if (notification.kind === 'cardCollection') {
    return (
      <Indicator
        disabled={notification.item.read}
        color="tangerine"
        size={8}
        offset={3}
        position="top-start"
      >
        <Stack gap={'xs'} align="stretch" h={'100%'}>
          <NotificationActivityStatus
            user={notification.item.user}
            collections={notification.item.collections}
            createdAt={notification.item.createdAt}
            type={notification.item.type}
          />
          <NotificationCardPreview
            card={notification.item.card}
            authorHandle={notification.item.user.handle}
            analyticsContext={props.analyticsContext}
          />
        </Stack>
      </Indicator>
    );
  }

  // Batched annotation notification — first annotation inline, the rest
  // behind a toggle
  if (notification.kind === 'annotation') {
    const item = notification.item;
    const [first, ...rest] = item.annotations;
    const remainingCount = rest.length;

    return (
      <Indicator
        disabled={item.read}
        color="tangerine"
        size={8}
        offset={3}
        position="top-start"
      >
        <Stack gap={'xs'} align="stretch" h={'100%'}>
          <NotificationActivityStatus
            user={item.user}
            createdAt={item.createdAt}
            type={item.type}
            iconColor="lime"
          />
          {first && (
            <AnnotationCard
              annotation={first}
              cardAuthor={first.author}
              showAuthor
              showActions
              linkToAnnotation
              viaCardId={first.id}
              analyticsContext={props.analyticsContext}
            />
          )}
          {remainingCount > 0 && (
            <Box>
              <Button
                size="compact-xs"
                variant="light"
                color="gray"
                onClick={() => setAnnotationsExpanded((value) => !value)}
              >
                {annotationsExpanded ? 'Hide' : 'Show'} {remainingCount} more{' '}
                {remainingCount === 1 ? 'annotation' : 'annotations'}
              </Button>
              {annotationsExpanded && (
                <Stack gap={'xs'} mt={'xs'} align="stretch">
                  {rest.map((annotation) => (
                    <AnnotationCard
                      key={annotation.id}
                      annotation={annotation}
                      cardAuthor={annotation.author}
                      showAuthor
                      showActions
                      linkToAnnotation
                      viaCardId={annotation.id}
                      analyticsContext={props.analyticsContext}
                    />
                  ))}
                </Stack>
              )}
            </Box>
          )}
        </Stack>
      </Indicator>
    );
  }

  // Fallback (should never reach here if all notification types are handled)
  return null;
}

/** Notification cards can be URL or annotation cards */
function NotificationCardPreview(props: {
  card:
    | CardCollectionNotificationItem['card']
    | NonNullable<MentionNotificationItem['card']>;
  authorHandle: string;
  analyticsContext?: CardSaveAnalyticsContext;
}) {
  if (props.card.type === 'ANNOTATION') {
    return (
      <AnnotationCard
        annotation={props.card}
        cardAuthor={props.card.author}
        showAuthor
        showActions
        linkToAnnotation
        viaCardId={props.card.id}
        analyticsContext={props.analyticsContext}
      />
    );
  }

  return (
    <UrlCard
      id={props.card.id}
      url={props.card.url}
      uri={props.card.uri}
      note={props.card.note}
      cardAuthor={props.card.author}
      cardContent={props.card.cardContent}
      urlLibraryCount={props.card.urlLibraryCount}
      urlIsInLibrary={props.card.urlInLibrary}
      urlConnectionCount={props.card.urlConnectionCount ?? 0}
      urlIsConnected={props.card.urlIsConnected}
      authorHandle={props.authorHandle}
      viaCardId={props.card.id}
      analyticsContext={props.analyticsContext}
    />
  );
}
