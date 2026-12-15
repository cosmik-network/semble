import { CardAddedToLibraryEventHandler } from '../../application/eventHandlers/CardAddedToLibraryEventHandler';
import { CardAddedToCollectionEventHandler } from '../../application/eventHandlers/CardAddedToCollectionEventHandler';
import { ConnectionCreatedEventHandler } from '../../application/eventHandlers/ConnectionCreatedEventHandler';
import { AddActivityToFeedUseCase } from '../../application/useCases/commands/AddActivityToFeedUseCase';
import { CardAddedToLibraryEvent } from '../../../cards/domain/events/CardAddedToLibraryEvent';
import { CardAddedToCollectionEvent } from '../../../cards/domain/events/CardAddedToCollectionEvent';
import { ConnectionCreatedEvent } from '../../../cards/domain/events/ConnectionCreatedEvent';
import { CardId } from '../../../cards/domain/value-objects/CardId';
import { CollectionId } from '../../../cards/domain/value-objects/CollectionId';
import { ConnectionId } from '../../../cards/domain/value-objects/ConnectionId';
import { CuratorId } from '../../../cards/domain/value-objects/CuratorId';
import { ok } from '../../../../shared/core/Result';

const ACTOR = 'did:plc:actor';
const CARD_ID = '33333333-3333-4333-8333-333333333333';
const COLLECTION_ID = '44444444-4444-4444-8444-444444444444';
const CONNECTION_ID = '55555555-5555-4555-8555-555555555555';

function makeUseCase() {
  return { execute: jest.fn(async () => ok({ activityId: 'activity-id' })) };
}

describe('feed activity event handlers', () => {
  it('forwards fresh library events to the feed use case', async () => {
    const useCase = makeUseCase();
    const handler = new CardAddedToLibraryEventHandler(useCase as any);

    const event = CardAddedToLibraryEvent.create(
      CardId.createFromString(CARD_ID).unwrap(),
      CuratorId.create(ACTOR).unwrap(),
      new Date(),
    ).unwrap();

    const result = await handler.handle(event);
    expect(result.isOk()).toBe(true);
    expect(useCase.execute).toHaveBeenCalledWith(
      expect.objectContaining({ cardId: CARD_ID }),
    );
  });

  it('skips historical (backfill-replayed) library events', async () => {
    const useCase = makeUseCase();
    const handler = new CardAddedToLibraryEventHandler(useCase as any);

    const event = CardAddedToLibraryEvent.create(
      CardId.createFromString(CARD_ID).unwrap(),
      CuratorId.create(ACTOR).unwrap(),
      new Date(Date.now() - 25 * 60 * 60 * 1000), // 25 hours ago
    ).unwrap();

    const result = await handler.handle(event);
    expect(result.isOk()).toBe(true);
    expect(useCase.execute).not.toHaveBeenCalled();
  });

  it('forwards fresh collection events to the feed use case', async () => {
    const useCase = makeUseCase();
    const handler = new CardAddedToCollectionEventHandler(useCase as any);

    const event = CardAddedToCollectionEvent.create(
      CardId.createFromString(CARD_ID).unwrap(),
      CollectionId.createFromString(COLLECTION_ID).unwrap(),
      CuratorId.create(ACTOR).unwrap(),
      new Date(),
    ).unwrap();

    const result = await handler.handle(event);
    expect(result.isOk()).toBe(true);
    expect(useCase.execute).toHaveBeenCalledWith(
      expect.objectContaining({ cardId: CARD_ID }),
    );
  });

  it('skips historical (backfill-replayed) collection events', async () => {
    const useCase = makeUseCase();
    const handler = new CardAddedToCollectionEventHandler(useCase as any);

    const event = CardAddedToCollectionEvent.create(
      CardId.createFromString(CARD_ID).unwrap(),
      CollectionId.createFromString(COLLECTION_ID).unwrap(),
      CuratorId.create(ACTOR).unwrap(),
      new Date(Date.now() - 25 * 60 * 60 * 1000), // 25 hours ago
    ).unwrap();

    const result = await handler.handle(event);
    expect(result.isOk()).toBe(true);
    expect(useCase.execute).not.toHaveBeenCalled();
  });

  it('forwards fresh connection events to the feed use case', async () => {
    const useCase = makeUseCase();
    const handler = new ConnectionCreatedEventHandler(useCase as any);

    const event = ConnectionCreatedEvent.create(
      ConnectionId.createFromString(CONNECTION_ID).unwrap(),
      CuratorId.create(ACTOR).unwrap(),
    ).unwrap();

    const result = await handler.handle(event);
    expect(result.isOk()).toBe(true);
    expect(useCase.execute).toHaveBeenCalledWith(
      expect.objectContaining({ connectionId: CONNECTION_ID }),
    );
  });

  it('skips connection events older than the cutoff (e.g. long-queued)', async () => {
    const useCase = makeUseCase();
    const handler = new ConnectionCreatedEventHandler(useCase as any);

    const event = ConnectionCreatedEvent.reconstruct(
      ConnectionId.createFromString(CONNECTION_ID).unwrap(),
      CuratorId.create(ACTOR).unwrap(),
      new Date(Date.now() - 25 * 60 * 60 * 1000), // 25 hours ago
    ).unwrap();

    const result = await handler.handle(event);
    expect(result.isOk()).toBe(true);
    expect(useCase.execute).not.toHaveBeenCalled();
  });
});
