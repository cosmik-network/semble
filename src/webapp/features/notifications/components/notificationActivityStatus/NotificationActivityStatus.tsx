import {
  Anchor,
  Box,
  Card,
  Group,
  Menu,
  MenuDropdown,
  MenuTarget,
  ScrollArea,
  Spoiler,
  Stack,
  Text,
  ThemeIcon,
} from '@mantine/core';
import RichTextRenderer from '@/components/contentDisplay/richTextRenderer/RichTextRenderer';
import {
  NotificationItem,
  Collection,
  NotificationType,
  CollectionAccessType,
} from '@/api-client';

import { Fragment } from 'react';
import clsx from 'clsx';
import styles from '../../../feeds/components/feedActivityStatus/FeedActivityStatus.module.css';
import unreadStyles from './NotificationActivityStatus.module.css';
import { getRelativeTime } from '@/lib/utils/time';
import { getRecordKey } from '@/lib/utils/atproto';
import { sanitizeText } from '@/lib/utils/text';
import { renderNotificationTypeIcon } from '../../lib/utils/icon';
import {
  LinkAvatar,
  LinkMenuItem,
  LinkText,
} from '@/components/link/MantineLink';
import { isBotAccount } from '@/features/platforms/bluesky/lib/utils/account';
import BotLabel from '@/features/profile/components/botLabel/BotLabel';

interface Props {
  user: NotificationItem['user'];
  collections?: Collection[];
  createdAt: string;
  type: NotificationType;
  followButton?: React.ReactNode;
  note?: string;
  iconColor?: string;
  mentionSource?: 'NOTE' | 'CONNECTION' | 'COLLECTION' | 'ANNOTATION';
  isAnnotation?: boolean;
  unread?: boolean;
}

export default function NotificationActivityStatus(props: Props) {
  const MAX_DISPLAYED = 2;
  const time = getRelativeTime(props.createdAt);
  const typeIcon = renderNotificationTypeIcon(props.type, { size: 10 });

  const getActivityText = () => {
    const collections = props.collections ?? [];
    const displayedCollections = collections.slice(0, MAX_DISPLAYED);
    const remainingCollections = collections.slice(
      MAX_DISPLAYED,
      collections.length,
    );
    const remainingCount = collections.length - MAX_DISPLAYED;
    const cardNoun = props.isAnnotation ? 'annotation' : 'card';

    const userName = (
      <Group
        gap={'xs'}
        wrap="nowrap"
        component={'span'}
        display={'inline-flex'}
      >
        <LinkText href={`/profile/${props.user.handle}`} fw={600} c={'bright'}>
          {sanitizeText(props.user.name)}
        </LinkText>
        {isBotAccount(props.user) && <BotLabel />}
      </Group>
    );

    switch (props.type) {
      case NotificationType.USER_ADDED_YOUR_CARD:
        return (
          <Fragment>
            {userName}{' '}
            {collections.length === 0 ? (
              <Text span>
                {props.isAnnotation
                  ? 'added your annotation to their library'
                  : 'added your card to their library'}
              </Text>
            ) : (
              <Fragment>
                <Text span>added your {cardNoun} to </Text>
                {renderCollections(
                  displayedCollections,
                  remainingCollections,
                  remainingCount,
                )}
              </Fragment>
            )}
          </Fragment>
        );
      case NotificationType.USER_ADDED_YOUR_BSKY_POST:
        return (
          <Fragment>
            {userName}{' '}
            {collections.length === 0 ? (
              <Text span>added your post to their library</Text>
            ) : (
              <Fragment>
                <Text span>added your post to </Text>
                {renderCollections(
                  displayedCollections,
                  remainingCollections,
                  remainingCount,
                )}
              </Fragment>
            )}
          </Fragment>
        );
      case NotificationType.USER_ADDED_YOUR_COLLECTION:
        return (
          <Fragment>
            {userName}{' '}
            {collections.length === 0 ? (
              <Text span>added your collection to their library</Text>
            ) : (
              <Fragment>
                <Text span>added your collection to </Text>
                {renderCollections(
                  displayedCollections,
                  remainingCollections,
                  remainingCount,
                )}
              </Fragment>
            )}
          </Fragment>
        );
      case NotificationType.SUBSCRIBED_USER_ADDED_CARD:
      case NotificationType.USER_ADDED_CARD_TO_SUBSCRIBED_COLLECTION:
        return (
          <Fragment>
            {userName}{' '}
            {collections.length === 0 ? (
              <Text span>
                {props.isAnnotation
                  ? 'added an annotation to their library'
                  : 'added to library'}
              </Text>
            ) : (
              <Fragment>
                <Text span>
                  {props.isAnnotation ? 'added an annotation to ' : 'added to '}
                </Text>
                {renderCollections(
                  displayedCollections,
                  remainingCollections,
                  remainingCount,
                )}
              </Fragment>
            )}
          </Fragment>
        );
      case NotificationType.USER_ADDED_TO_YOUR_COLLECTION:
        return (
          <Fragment>
            {userName}{' '}
            {collections.length === 0 ? (
              <Text span>
                added {props.isAnnotation ? 'an annotation' : 'a card'} to your
                collection
              </Text>
            ) : (
              <Fragment>
                <Text span>
                  added {props.isAnnotation ? 'an annotation' : 'a card'}{' '}
                  to{' '}
                </Text>
                {renderCollections(
                  displayedCollections,
                  remainingCollections,
                  remainingCount,
                )}
              </Fragment>
            )}
          </Fragment>
        );
      case NotificationType.USER_MENTIONED_YOU:
        return (
          <Fragment>
            {userName}{' '}
            <Text span>
              {props.mentionSource === 'CONNECTION'
                ? 'mentioned you in a connection'
                : props.mentionSource === 'COLLECTION'
                  ? 'mentioned you in a collection'
                  : props.mentionSource === 'ANNOTATION'
                    ? 'mentioned you in an annotation'
                    : 'mentioned you in a note'}
            </Text>
          </Fragment>
        );
      case NotificationType.USER_FOLLOWED_YOU:
        return (
          <Fragment>
            {userName} <Text span>started following you</Text>
          </Fragment>
        );
      case NotificationType.USER_FOLLOWED_YOUR_COLLECTION:
        return (
          <Fragment>
            {userName}{' '}
            {collections.length === 0 ? (
              <Text span>started following your collection</Text>
            ) : (
              <Fragment>
                <Text span>started following </Text>
                {renderCollections(
                  displayedCollections,
                  remainingCollections,
                  remainingCount,
                )}
              </Fragment>
            )}
          </Fragment>
        );
      case NotificationType.USER_CONNECTED_YOUR_URL:
        return (
          <Fragment>
            {userName} <Text span>connected a card in your library</Text>
          </Fragment>
        );
      case NotificationType.USER_CONNECTED_YOUR_POST:
        return (
          <Fragment>
            {userName} <Text span>connected your post</Text>
          </Fragment>
        );
      case NotificationType.USER_CONNECTED_YOUR_COLLECTION:
        return (
          <Fragment>
            {userName} <Text span>connected your collection</Text>
          </Fragment>
        );
      case NotificationType.USER_CONNECTED_YOUR_ANNOTATION:
        return (
          <Fragment>
            {userName} <Text span>connected an annotation in your library</Text>
          </Fragment>
        );
      case NotificationType.USER_ANNOTATED_YOUR_URL:
        return (
          <Fragment>
            {userName} <Text span>annotated a link in your library</Text>
          </Fragment>
        );
      case NotificationType.SUBSCRIBED_USER_ANNOTATED_URL:
        return (
          <Fragment>
            {userName} <Text span>annotated a passage</Text>
          </Fragment>
        );
      case NotificationType.SUBSCRIBED_USER_MADE_CONNECTION:
        return (
          <Fragment>
            {userName} <Text span>made a connection</Text>
          </Fragment>
        );
      case NotificationType.USER_CONNECTED_SUBSCRIBED_COLLECTION:
        return (
          <Fragment>
            {userName}{' '}
            <Text span>connected a collection you&apos;re subscribed to</Text>
          </Fragment>
        );
      case NotificationType.USER_ADDED_SUBSCRIBED_COLLECTION:
        return (
          <Fragment>
            {userName}{' '}
            {collections.length === 0 ? (
              <Text span>saved a collection you&apos;re subscribed to</Text>
            ) : (
              <Fragment>
                <Text span>
                  added a collection you&apos;re subscribed to into{' '}
                </Text>
                {renderCollections(
                  displayedCollections,
                  remainingCollections,
                  remainingCount,
                )}
              </Fragment>
            )}
          </Fragment>
        );
      default:
        return (
          <Fragment>
            {userName} <Text span>performed an action</Text>
          </Fragment>
        );
    }
  };

  const renderCollections = (
    displayedCollections: Collection[],
    remainingCollections: Collection[],
    remainingCount: number,
  ) => (
    <Fragment>
      {displayedCollections.map((collection: Collection, index: number) => (
        <span key={collection.id}>
          <Anchor
            href={`/profile/${collection.author.handle}/collections/${getRecordKey(collection.uri!)}`}
            c={
              collection.accessType === CollectionAccessType.OPEN
                ? 'green'
                : 'grape'
            }
            fw={500}
          >
            {collection.name}
          </Anchor>
          {index < displayedCollections.length - 1 ? ', ' : ''}
        </span>
      ))}
      {remainingCount > 0 && <Text span>{' and '}</Text>}
      {remainingCount > 0 && (
        <Menu shadow="sm" position="bottom-start">
          <MenuTarget>
            <Text
              fw={600}
              c={'gray'}
              style={{ cursor: 'pointer', userSelect: 'none' }}
              span
            >
              {remainingCount} other collection
              {remainingCount > 1 ? 's' : ''}
            </Text>
          </MenuTarget>
          <MenuDropdown maw={380}>
            <ScrollArea.Autosize mah={150} type="auto">
              {remainingCollections.map((c) => (
                <LinkMenuItem
                  key={c.id}
                  href={`/profile/${c.author.handle}/collections/${getRecordKey(c.uri!)}`}
                  target="_blank"
                  c={
                    c.accessType === CollectionAccessType.OPEN
                      ? 'green'
                      : 'grape'
                  }
                  fw={500}
                >
                  {c.name}
                </LinkMenuItem>
              ))}
            </ScrollArea.Autosize>
          </MenuDropdown>
        </Menu>
      )}
    </Fragment>
  );

  return (
    <Box pos="relative">
      <Card
        p={0}
        className={clsx(styles.root, props.unread && unreadStyles.unread)}
        radius={'lg'}
      >
        <Stack gap={'xs'} p={'xs'}>
          <Group gap={'xs'} justify="space-between" wrap="nowrap">
            <Group gap={'xs'} align="center" wrap="nowrap">
              <Box
                pos="relative"
                style={{ display: 'inline-block', flexShrink: 0 }}
              >
                <LinkAvatar
                  href={`/profile/${props.user.handle}`}
                  src={props.user.avatarUrl?.replace(
                    'avatar',
                    'avatar_thumbnail',
                  )}
                  alt={`${props.user.name}'s' avatar`}
                />
                {typeIcon && (
                  <ThemeIcon
                    size={20}
                    radius="xl"
                    pos="absolute"
                    bottom={-4}
                    right={-5}
                    color={props.iconColor}
                    style={{
                      border:
                        '2px solid light-dark(var(--mantine-color-gray-1), var(--mantine-color-dark-4))',
                    }}
                  >
                    {typeIcon}
                  </ThemeIcon>
                )}
              </Box>

              <Text fw={500}>
                {getActivityText()}
                <Text fz={'sm'} fw={600} c={'gray'} display={'block'} span>
                  {time}
                </Text>
              </Text>
            </Group>
            <Box style={{ flexShrink: 0 }}>{props.followButton}</Box>
          </Group>
          {props.note && (
            <Spoiler
              showLabel={'Read more'}
              hideLabel={'See less'}
              maxHeight={100}
            >
              <RichTextRenderer
                text={props.note}
                textProps={{ fw: 500, fs: 'italic', c: 'gray' }}
              />
            </Spoiler>
          )}
        </Stack>
      </Card>
      {props.unread && <span className={unreadStyles.newTag}>New</span>}
    </Box>
  );
}
