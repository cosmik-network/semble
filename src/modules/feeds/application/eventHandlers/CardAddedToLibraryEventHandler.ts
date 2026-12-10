import { CardAddedToLibraryEvent } from '../../../cards/domain/events/CardAddedToLibraryEvent';
import { IEventHandler } from '../../../../shared/application/events/IEventSubscriber';
import { Result, ok, err } from '../../../../shared/core/Result';
import { AddActivityToFeedUseCase } from '../useCases/commands/AddActivityToFeedUseCase';
import { ActivityTypeEnum } from '../../../feeds/domain/value-objects/ActivityType';
import { isHistoricalEvent } from '../isHistoricalEvent';

export class CardAddedToLibraryEventHandler implements IEventHandler<CardAddedToLibraryEvent> {
  constructor(private addActivityToFeedUseCase: AddActivityToFeedUseCase) {}

  async handle(event: CardAddedToLibraryEvent): Promise<Result<void>> {
    // Backfill replays carry the record's historical timestamp — don't
    // fan them out into followers' feeds
    if (isHistoricalEvent(event.addedAt)) {
      console.log(
        `[FEEDS] Skipping historical library activity event (addedAt: ${event.addedAt.toISOString()}) - cardId: ${event.cardId.getStringValue()}`,
      );
      return ok(undefined);
    }

    const result = await this.addActivityToFeedUseCase.execute({
      type: ActivityTypeEnum.CARD_COLLECTED,
      actorId: event.curatorId.value,
      cardId: event.cardId.getStringValue(),
      collectionIds: undefined, // Library event has no collections
      createdAt: event.addedAt,
    });

    if (result.isErr()) {
      console.error('Failed to add library activity to feed:', result.error);
      return err(result.error);
    }

    return ok(undefined);
  }
}
