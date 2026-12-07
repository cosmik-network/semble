import { CardAddedToLibraryEvent } from '../../../cards/domain/events/CardAddedToLibraryEvent';
import { CardAddedToCollectionEvent } from '../../../cards/domain/events/CardAddedToCollectionEvent';
import { IEventHandler } from '../../../../shared/application/events/IEventSubscriber';
import { Result, ok } from '../../../../shared/core/Result';
import { CardActivityBundlingSaga } from '../sagas/CardActivityBundlingSaga';
import { isHistoricalEvent } from '../isHistoricalEvent';

/**
 * Forwards CardAddedToLibrary + CardAddedToCollection events into the
 * bundling saga. Single thin handler used for both event names.
 */
export class CardActivityBufferingHandler implements IEventHandler<
  CardAddedToLibraryEvent | CardAddedToCollectionEvent
> {
  constructor(private saga: CardActivityBundlingSaga) {}

  async handle(
    event: CardAddedToLibraryEvent | CardAddedToCollectionEvent,
  ): Promise<Result<void>> {
    // Backfill replays carry the record's historical timestamp — don't
    // buffer them into notification bundles
    if (isHistoricalEvent(event.addedAt)) {
      console.log(
        `[NOTIFICATIONS] Skipping historical card activity event (addedAt: ${event.addedAt.toISOString()}) - cardId: ${event.cardId.getStringValue()}`,
      );
      return ok(undefined);
    }

    return this.saga.handleCardEvent(event);
  }
}
