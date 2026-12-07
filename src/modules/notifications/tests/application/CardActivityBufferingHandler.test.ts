import { CardActivityBufferingHandler } from '../../application/eventHandlers/CardActivityBufferingHandler';
import { CardAddedToLibraryEvent } from '../../../cards/domain/events/CardAddedToLibraryEvent';
import { CardAddedToCollectionEvent } from '../../../cards/domain/events/CardAddedToCollectionEvent';
import { CardId } from '../../../cards/domain/value-objects/CardId';
import { CollectionId } from '../../../cards/domain/value-objects/CollectionId';
import { CuratorId } from '../../../cards/domain/value-objects/CuratorId';
import { ok } from '../../../../shared/core/Result';

const ACTOR = 'did:plc:actor';
const CARD_ID = '33333333-3333-4333-8333-333333333333';
const COLLECTION_ID = '44444444-4444-4444-8444-444444444444';

function makeHandler() {
  const saga = { handleCardEvent: jest.fn(async () => ok(undefined)) };
  const handler = new CardActivityBufferingHandler(saga as any);
  return { handler, saga };
}

describe('CardActivityBufferingHandler', () => {
  it('forwards fresh card-added-to-library events into the saga', async () => {
    const { handler, saga } = makeHandler();

    const event = CardAddedToLibraryEvent.create(
      CardId.createFromString(CARD_ID).unwrap(),
      CuratorId.create(ACTOR).unwrap(),
      new Date(),
    ).unwrap();

    const result = await handler.handle(event);
    expect(result.isOk()).toBe(true);
    expect(saga.handleCardEvent).toHaveBeenCalledWith(event);
  });

  it('forwards fresh card-added-to-collection events into the saga', async () => {
    const { handler, saga } = makeHandler();

    const event = CardAddedToCollectionEvent.create(
      CardId.createFromString(CARD_ID).unwrap(),
      CollectionId.createFromString(COLLECTION_ID).unwrap(),
      CuratorId.create(ACTOR).unwrap(),
      new Date(),
    ).unwrap();

    const result = await handler.handle(event);
    expect(result.isOk()).toBe(true);
    expect(saga.handleCardEvent).toHaveBeenCalledWith(event);
  });

  it('skips historical (backfill-replayed) library events', async () => {
    const { handler, saga } = makeHandler();

    // Backfill replays carry the AT Protocol record's timestamp on addedAt
    const event = CardAddedToLibraryEvent.create(
      CardId.createFromString(CARD_ID).unwrap(),
      CuratorId.create(ACTOR).unwrap(),
      new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
    ).unwrap();

    const result = await handler.handle(event);
    expect(result.isOk()).toBe(true);
    expect(saga.handleCardEvent).not.toHaveBeenCalled();
  });

  it('skips historical (backfill-replayed) collection events', async () => {
    const { handler, saga } = makeHandler();

    const event = CardAddedToCollectionEvent.create(
      CardId.createFromString(CARD_ID).unwrap(),
      CollectionId.createFromString(COLLECTION_ID).unwrap(),
      CuratorId.create(ACTOR).unwrap(),
      new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
    ).unwrap();

    const result = await handler.handle(event);
    expect(result.isOk()).toBe(true);
    expect(saga.handleCardEvent).not.toHaveBeenCalled();
  });
});
