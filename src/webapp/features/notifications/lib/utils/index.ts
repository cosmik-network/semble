import type {
  NotificationItem,
  ConnectionCreatedNotificationItem,
  CardCollectionNotificationItem,
  FollowNotificationItem,
  MentionNotificationItem,
  AnnotationBatchNotificationItem,
} from '@/api-client';
import { NotificationType } from '@/api-client';

export type NotificationKind =
  | 'connection'
  | 'follow'
  | 'cardCollection'
  | 'mention'
  | 'annotation';

type ClassifiedNotification =
  | {
      kind: 'connection';
      item: ConnectionCreatedNotificationItem;
    }
  | { kind: 'follow'; item: FollowNotificationItem }
  | { kind: 'cardCollection'; item: CardCollectionNotificationItem }
  | { kind: 'mention'; item: MentionNotificationItem }
  | { kind: 'annotation'; item: AnnotationBatchNotificationItem };

export const classifyNotification = (
  item: NotificationItem,
): ClassifiedNotification => {
  switch (item.type) {
    case NotificationType.USER_CONNECTED_YOUR_URL:
    case NotificationType.USER_CONNECTED_YOUR_POST:
    case NotificationType.USER_CONNECTED_YOUR_COLLECTION:
    case NotificationType.USER_CONNECTED_YOUR_ANNOTATION:
    case NotificationType.SUBSCRIBED_USER_MADE_CONNECTION:
    case NotificationType.USER_CONNECTED_SUBSCRIBED_COLLECTION:
      return { kind: 'connection', item };
    case NotificationType.USER_FOLLOWED_YOU:
    case NotificationType.USER_FOLLOWED_YOUR_COLLECTION:
      return { kind: 'follow', item };
    case NotificationType.USER_ADDED_YOUR_CARD:
    case NotificationType.USER_ADDED_YOUR_BSKY_POST:
    case NotificationType.USER_ADDED_YOUR_COLLECTION:
    case NotificationType.USER_ADDED_TO_YOUR_COLLECTION:
    case NotificationType.SUBSCRIBED_USER_ADDED_CARD:
    case NotificationType.USER_ADDED_CARD_TO_SUBSCRIBED_COLLECTION:
    case NotificationType.USER_ADDED_SUBSCRIBED_COLLECTION:
      return { kind: 'cardCollection', item };
    case NotificationType.USER_MENTIONED_YOU:
      return { kind: 'mention', item };
    case NotificationType.USER_ANNOTATED_YOUR_URL:
    case NotificationType.SUBSCRIBED_USER_ANNOTATED_URL:
      return { kind: 'annotation', item };
  }
};
