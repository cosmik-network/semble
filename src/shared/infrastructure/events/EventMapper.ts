import { IDomainEvent } from '../../domain/events/IDomainEvent';
import { CardAddedToLibraryEvent } from '../../../modules/cards/domain/events/CardAddedToLibraryEvent';
import { CardAddedToCollectionEvent } from '../../../modules/cards/domain/events/CardAddedToCollectionEvent';
import { CardRemovedFromLibraryEvent } from '../../../modules/cards/domain/events/CardRemovedFromLibraryEvent';
import { CardTypeEnum } from '../../../modules/cards/domain/value-objects/CardType';
import { CardRemovedFromCollectionEvent } from '../../../modules/cards/domain/events/CardRemovedFromCollectionEvent';
import { CollectionCreatedEvent } from '../../../modules/cards/domain/events/CollectionCreatedEvent';
import { UrlCardMetadataUpdatedEvent } from '../../../modules/cards/domain/events/UrlCardMetadataUpdatedEvent';
import { UserFollowedTargetEvent } from '../../../modules/user/domain/events/UserFollowedTargetEvent';
import { UserUnfollowedTargetEvent } from '../../../modules/user/domain/events/UserUnfollowedTargetEvent';
import { ConnectionCreatedEvent } from '../../../modules/cards/domain/events/ConnectionCreatedEvent';
import { ConnectionRemovedEvent } from '../../../modules/cards/domain/events/ConnectionRemovedEvent';
import { NoteCardUpdatedEvent } from '../../../modules/cards/domain/events/NoteCardUpdatedEvent';
import { AnnotationCardUpdatedEvent } from '../../../modules/cards/domain/events/AnnotationCardUpdatedEvent';
import { ConnectionUpdatedEvent } from '../../../modules/cards/domain/events/ConnectionUpdatedEvent';
import { CollectionUpdatedEvent } from '../../../modules/cards/domain/events/CollectionUpdatedEvent';
import { CardId } from '../../../modules/cards/domain/value-objects/CardId';
import { CollectionId } from '../../../modules/cards/domain/value-objects/CollectionId';
import { ConnectionId } from '../../../modules/cards/domain/value-objects/ConnectionId';
import { CuratorId } from '../../../modules/cards/domain/value-objects/CuratorId';
import { DID } from '../../../modules/user/domain/value-objects/DID';
import { FollowTargetType } from '../../../modules/user/domain/value-objects/FollowTargetType';
import { UniqueEntityID } from '../../domain/UniqueEntityID';
import { EventNames } from './EventConfig';

export interface SerializedEvent {
  eventType: string;
  aggregateId: string;
  dateTimeOccurred: string;
}

export interface SerializedCardAddedToLibraryEvent extends SerializedEvent {
  eventType: typeof EventNames.CARD_ADDED_TO_LIBRARY;
  cardId: string;
  curatorId: string;
  addedAt: string;
}

export interface SerializedCardAddedToCollectionEvent extends SerializedEvent {
  eventType: typeof EventNames.CARD_ADDED_TO_COLLECTION;
  cardId: string;
  collectionId: string;
  addedBy: string;
  addedAt: string;
}

export interface SerializedCardRemovedFromLibraryEvent extends SerializedEvent {
  eventType: typeof EventNames.CARD_REMOVED_FROM_LIBRARY;
  cardId: string;
  curatorId: string;
  removedCard?: {
    cardType: string;
    url?: string;
    exactNormalized?: string[];
  };
}

export interface SerializedCardRemovedFromCollectionEvent extends SerializedEvent {
  eventType: typeof EventNames.CARD_REMOVED_FROM_COLLECTION;
  cardId: string;
  collectionId: string;
  removedBy: string;
}

export interface SerializedUrlCardMetadataUpdatedEvent extends SerializedEvent {
  eventType: typeof EventNames.URL_CARD_METADATA_UPDATED;
  cardId: string;
  curatorId: string;
  url: string;
}

export interface SerializedCollectionCreatedEvent extends SerializedEvent {
  eventType: typeof EventNames.COLLECTION_CREATED;
  collectionId: string;
  authorId: string;
  collectionName: string;
}

export interface SerializedUserFollowedTargetEvent extends SerializedEvent {
  eventType: typeof EventNames.USER_FOLLOWED_TARGET;
  followId: string;
  followerId: string;
  targetId: string;
  targetType: 'USER' | 'COLLECTION';
  createdAt: string;
}

export interface SerializedUserUnfollowedTargetEvent extends SerializedEvent {
  eventType: typeof EventNames.USER_UNFOLLOWED_TARGET;
  followId: string;
  followerId: string;
  targetId: string;
  targetType: 'USER' | 'COLLECTION';
}

export interface SerializedConnectionCreatedEvent extends SerializedEvent {
  eventType: typeof EventNames.CONNECTION_CREATED;
  connectionId: string;
  curatorId: string;
}

export interface SerializedConnectionRemovedEvent extends SerializedEvent {
  eventType: typeof EventNames.CONNECTION_REMOVED;
  connectionId: string;
  curatorId: string;
}

export interface SerializedNoteCardUpdatedEvent extends SerializedEvent {
  eventType: typeof EventNames.NOTE_CARD_UPDATED;
  cardId: string;
  curatorId: string;
}

export interface SerializedAnnotationCardUpdatedEvent extends SerializedEvent {
  eventType: typeof EventNames.ANNOTATION_CARD_UPDATED;
  cardId: string;
  curatorId: string;
}

export interface SerializedConnectionUpdatedEvent extends SerializedEvent {
  eventType: typeof EventNames.CONNECTION_UPDATED;
  connectionId: string;
  curatorId: string;
}

export interface SerializedCollectionUpdatedEvent extends SerializedEvent {
  eventType: typeof EventNames.COLLECTION_UPDATED;
  collectionId: string;
  authorId: string;
}

export type SerializedEventUnion =
  | SerializedCardAddedToLibraryEvent
  | SerializedCardAddedToCollectionEvent
  | SerializedCardRemovedFromLibraryEvent
  | SerializedCardRemovedFromCollectionEvent
  | SerializedUrlCardMetadataUpdatedEvent
  | SerializedCollectionCreatedEvent
  | SerializedUserFollowedTargetEvent
  | SerializedUserUnfollowedTargetEvent
  | SerializedConnectionCreatedEvent
  | SerializedConnectionRemovedEvent
  | SerializedNoteCardUpdatedEvent
  | SerializedAnnotationCardUpdatedEvent
  | SerializedConnectionUpdatedEvent
  | SerializedCollectionUpdatedEvent;

export class EventMapper {
  static toSerialized(event: IDomainEvent): SerializedEventUnion {
    if (event instanceof CardAddedToLibraryEvent) {
      return {
        eventType: EventNames.CARD_ADDED_TO_LIBRARY,
        aggregateId: event.getAggregateId().toString(),
        dateTimeOccurred: event.dateTimeOccurred.toISOString(),
        cardId: event.cardId.getValue().toString(),
        curatorId: event.curatorId.value,
        addedAt: event.addedAt.toISOString(),
      };
    }

    if (event instanceof CardAddedToCollectionEvent) {
      return {
        eventType: EventNames.CARD_ADDED_TO_COLLECTION,
        aggregateId: event.getAggregateId().toString(),
        dateTimeOccurred: event.dateTimeOccurred.toISOString(),
        cardId: event.cardId.getValue().toString(),
        collectionId: event.collectionId.getValue().toString(),
        addedBy: event.addedBy.value,
        addedAt: event.addedAt.toISOString(),
      };
    }

    if (event instanceof CardRemovedFromLibraryEvent) {
      return {
        eventType: EventNames.CARD_REMOVED_FROM_LIBRARY,
        aggregateId: event.getAggregateId().toString(),
        dateTimeOccurred: event.dateTimeOccurred.toISOString(),
        cardId: event.cardId.getValue().toString(),
        curatorId: event.curatorId.value,
        ...(event.removedCard
          ? {
              removedCard: {
                cardType: event.removedCard.cardType,
                url: event.removedCard.url,
                exactNormalized: event.removedCard.exactNormalized,
              },
            }
          : {}),
      };
    }

    if (event instanceof CardRemovedFromCollectionEvent) {
      return {
        eventType: EventNames.CARD_REMOVED_FROM_COLLECTION,
        aggregateId: event.getAggregateId().toString(),
        dateTimeOccurred: event.dateTimeOccurred.toISOString(),
        cardId: event.cardId.getValue().toString(),
        collectionId: event.collectionId.getValue().toString(),
        removedBy: event.removedBy.value,
      };
    }

    if (event instanceof UrlCardMetadataUpdatedEvent) {
      return {
        eventType: EventNames.URL_CARD_METADATA_UPDATED,
        aggregateId: event.getAggregateId().toString(),
        dateTimeOccurred: event.dateTimeOccurred.toISOString(),
        cardId: event.cardId.getValue().toString(),
        curatorId: event.curatorId.value,
        url: event.url,
      };
    }

    if (event instanceof CollectionCreatedEvent) {
      return {
        eventType: EventNames.COLLECTION_CREATED,
        aggregateId: event.getAggregateId().toString(),
        dateTimeOccurred: event.dateTimeOccurred.toISOString(),
        collectionId: event.collectionId.getValue().toString(),
        authorId: event.authorId.value,
        collectionName: event.collectionName,
      };
    }

    if (event instanceof UserFollowedTargetEvent) {
      return {
        eventType: EventNames.USER_FOLLOWED_TARGET,
        aggregateId: event.getAggregateId().toString(),
        dateTimeOccurred: event.dateTimeOccurred.toISOString(),
        followId: event.followId.toString(),
        followerId: event.followerId.value,
        targetId: event.targetId,
        targetType: event.targetType.value,
        createdAt: event.createdAt.toISOString(),
      };
    }

    if (event instanceof UserUnfollowedTargetEvent) {
      return {
        eventType: EventNames.USER_UNFOLLOWED_TARGET,
        aggregateId: event.getAggregateId().toString(),
        dateTimeOccurred: event.dateTimeOccurred.toISOString(),
        followId: event.followId.toString(),
        followerId: event.followerId.value,
        targetId: event.targetId,
        targetType: event.targetType.value,
      };
    }

    if (event instanceof ConnectionCreatedEvent) {
      return {
        eventType: EventNames.CONNECTION_CREATED,
        aggregateId: event.getAggregateId().toString(),
        dateTimeOccurred: event.dateTimeOccurred.toISOString(),
        connectionId: event.connectionId.getValue().toString(),
        curatorId: event.curatorId.value,
      };
    }

    if (event instanceof ConnectionRemovedEvent) {
      return {
        eventType: EventNames.CONNECTION_REMOVED,
        aggregateId: event.getAggregateId().toString(),
        dateTimeOccurred: event.dateTimeOccurred.toISOString(),
        connectionId: event.connectionId.getValue().toString(),
        curatorId: event.curatorId.value,
      };
    }

    if (event instanceof NoteCardUpdatedEvent) {
      return {
        eventType: EventNames.NOTE_CARD_UPDATED,
        aggregateId: event.getAggregateId().toString(),
        dateTimeOccurred: event.dateTimeOccurred.toISOString(),
        cardId: event.cardId.getValue().toString(),
        curatorId: event.curatorId.value,
      };
    }

    if (event instanceof AnnotationCardUpdatedEvent) {
      return {
        eventType: EventNames.ANNOTATION_CARD_UPDATED,
        aggregateId: event.getAggregateId().toString(),
        dateTimeOccurred: event.dateTimeOccurred.toISOString(),
        cardId: event.cardId.getValue().toString(),
        curatorId: event.curatorId.value,
      };
    }

    if (event instanceof ConnectionUpdatedEvent) {
      return {
        eventType: EventNames.CONNECTION_UPDATED,
        aggregateId: event.getAggregateId().toString(),
        dateTimeOccurred: event.dateTimeOccurred.toISOString(),
        connectionId: event.connectionId.getValue().toString(),
        curatorId: event.curatorId.value,
      };
    }

    if (event instanceof CollectionUpdatedEvent) {
      return {
        eventType: EventNames.COLLECTION_UPDATED,
        aggregateId: event.getAggregateId().toString(),
        dateTimeOccurred: event.dateTimeOccurred.toISOString(),
        collectionId: event.collectionId.getValue().toString(),
        authorId: event.authorId.value,
      };
    }

    throw new Error(
      `Unknown event type for serialization: ${event.constructor.name}`,
    );
  }

  static fromSerialized(eventData: SerializedEventUnion): IDomainEvent {
    switch (eventData.eventType) {
      case EventNames.CARD_ADDED_TO_LIBRARY: {
        const cardId = CardId.createFromString(eventData.cardId).unwrap();
        const curatorId = CuratorId.create(eventData.curatorId).unwrap();
        const addedAt = new Date(eventData.addedAt);
        const dateTimeOccurred = new Date(eventData.dateTimeOccurred);

        return CardAddedToLibraryEvent.reconstruct(
          cardId,
          curatorId,
          addedAt,
          dateTimeOccurred,
        ).unwrap();
      }
      case EventNames.CARD_ADDED_TO_COLLECTION: {
        const cardId = CardId.createFromString(eventData.cardId).unwrap();
        const collectionId = CollectionId.createFromString(
          eventData.collectionId,
        ).unwrap();
        const addedBy = CuratorId.create(eventData.addedBy).unwrap();
        const addedAt = new Date(eventData.addedAt);
        const dateTimeOccurred = new Date(eventData.dateTimeOccurred);

        return CardAddedToCollectionEvent.reconstruct(
          cardId,
          collectionId,
          addedBy,
          addedAt,
          dateTimeOccurred,
        ).unwrap();
      }
      case EventNames.CARD_REMOVED_FROM_LIBRARY: {
        const cardId = CardId.createFromString(eventData.cardId).unwrap();
        const curatorId = CuratorId.create(eventData.curatorId).unwrap();
        const dateTimeOccurred = new Date(eventData.dateTimeOccurred);

        return CardRemovedFromLibraryEvent.reconstruct(
          cardId,
          curatorId,
          dateTimeOccurred,
          eventData.removedCard
            ? {
                cardType: eventData.removedCard.cardType as CardTypeEnum,
                url: eventData.removedCard.url,
                exactNormalized: eventData.removedCard.exactNormalized,
              }
            : undefined,
        ).unwrap();
      }
      case EventNames.CARD_REMOVED_FROM_COLLECTION: {
        const cardId = CardId.createFromString(eventData.cardId).unwrap();
        const collectionId = CollectionId.createFromString(
          eventData.collectionId,
        ).unwrap();
        const removedBy = CuratorId.create(eventData.removedBy).unwrap();
        const dateTimeOccurred = new Date(eventData.dateTimeOccurred);

        return CardRemovedFromCollectionEvent.reconstruct(
          cardId,
          collectionId,
          removedBy,
          dateTimeOccurred,
        ).unwrap();
      }
      case EventNames.URL_CARD_METADATA_UPDATED: {
        const cardId = CardId.createFromString(eventData.cardId).unwrap();
        const curatorId = CuratorId.create(eventData.curatorId).unwrap();
        const dateTimeOccurred = new Date(eventData.dateTimeOccurred);

        return UrlCardMetadataUpdatedEvent.reconstruct(
          cardId,
          curatorId,
          eventData.url,
          dateTimeOccurred,
        ).unwrap();
      }
      case EventNames.COLLECTION_CREATED: {
        const collectionId = CollectionId.createFromString(
          eventData.collectionId,
        ).unwrap();
        const authorId = CuratorId.create(eventData.authorId).unwrap();
        const dateTimeOccurred = new Date(eventData.dateTimeOccurred);

        return CollectionCreatedEvent.reconstruct(
          collectionId,
          authorId,
          eventData.collectionName,
          dateTimeOccurred,
        ).unwrap();
      }
      case EventNames.USER_FOLLOWED_TARGET: {
        const followId = new UniqueEntityID(eventData.followId);
        const followerId = DID.create(eventData.followerId).unwrap();
        const targetType = FollowTargetType.create(
          eventData.targetType as any,
        ).unwrap();
        const createdAt = new Date(eventData.createdAt);
        const dateTimeOccurred = new Date(eventData.dateTimeOccurred);
        return UserFollowedTargetEvent.reconstruct(
          followId,
          followerId,
          eventData.targetId,
          targetType,
          createdAt,
          dateTimeOccurred,
        ).unwrap();
      }
      case EventNames.USER_UNFOLLOWED_TARGET: {
        const followId = new UniqueEntityID(eventData.followId);
        const followerId = DID.create(eventData.followerId).unwrap();
        const targetType = FollowTargetType.create(
          eventData.targetType as any,
        ).unwrap();
        const dateTimeOccurred = new Date(eventData.dateTimeOccurred);
        return UserUnfollowedTargetEvent.reconstruct(
          followId,
          followerId,
          eventData.targetId,
          targetType,
          dateTimeOccurred,
        ).unwrap();
      }
      case EventNames.CONNECTION_CREATED: {
        const connectionId = ConnectionId.createFromString(
          eventData.connectionId,
        ).unwrap();
        const curatorId = CuratorId.create(eventData.curatorId).unwrap();
        const dateTimeOccurred = new Date(eventData.dateTimeOccurred);
        return ConnectionCreatedEvent.reconstruct(
          connectionId,
          curatorId,
          dateTimeOccurred,
        ).unwrap();
      }
      case EventNames.CONNECTION_REMOVED: {
        const connectionId = ConnectionId.createFromString(
          eventData.connectionId,
        ).unwrap();
        const curatorId = CuratorId.create(eventData.curatorId).unwrap();
        const dateTimeOccurred = new Date(eventData.dateTimeOccurred);
        return ConnectionRemovedEvent.reconstruct(
          connectionId,
          curatorId,
          dateTimeOccurred,
        ).unwrap();
      }
      case EventNames.NOTE_CARD_UPDATED: {
        const cardId = CardId.createFromString(eventData.cardId).unwrap();
        const curatorId = CuratorId.create(eventData.curatorId).unwrap();
        const dateTimeOccurred = new Date(eventData.dateTimeOccurred);
        return NoteCardUpdatedEvent.reconstruct(
          cardId,
          curatorId,
          dateTimeOccurred,
        ).unwrap();
      }
      case EventNames.ANNOTATION_CARD_UPDATED: {
        const cardId = CardId.createFromString(eventData.cardId).unwrap();
        const curatorId = CuratorId.create(eventData.curatorId).unwrap();
        const dateTimeOccurred = new Date(eventData.dateTimeOccurred);
        return AnnotationCardUpdatedEvent.reconstruct(
          cardId,
          curatorId,
          dateTimeOccurred,
        ).unwrap();
      }
      case EventNames.CONNECTION_UPDATED: {
        const connectionId = ConnectionId.createFromString(
          eventData.connectionId,
        ).unwrap();
        const curatorId = CuratorId.create(eventData.curatorId).unwrap();
        const dateTimeOccurred = new Date(eventData.dateTimeOccurred);
        return ConnectionUpdatedEvent.reconstruct(
          connectionId,
          curatorId,
          dateTimeOccurred,
        ).unwrap();
      }
      case EventNames.COLLECTION_UPDATED: {
        const collectionId = CollectionId.createFromString(
          eventData.collectionId,
        ).unwrap();
        const authorId = CuratorId.create(eventData.authorId).unwrap();
        const dateTimeOccurred = new Date(eventData.dateTimeOccurred);
        return CollectionUpdatedEvent.reconstruct(
          collectionId,
          authorId,
          dateTimeOccurred,
        ).unwrap();
      }
      default:
        throw new Error(`Unknown event type for deserialization: ${eventData}`);
    }
  }
}
