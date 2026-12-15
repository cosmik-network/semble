import { CardAddedToCollectionEvent } from '../../../cards/domain/events/CardAddedToCollectionEvent';
import { IEventHandler } from '../../../../shared/application/events/IEventSubscriber';
import { Result, ok, err } from '../../../../shared/core/Result';
import { AddActivityToFeedUseCase } from '../useCases/commands/AddActivityToFeedUseCase';
import { ActivityTypeEnum } from '../../../feeds/domain/value-objects/ActivityType';
import { isHistoricalEvent } from '../isHistoricalEvent';

export class CardAddedToCollectionEventHandler implements IEventHandler<CardAddedToCollectionEvent> {
  constructor(private addActivityToFeedUseCase: AddActivityToFeedUseCase) {}

  async handle(event: CardAddedToCollectionEvent): Promise<Result<void>> {
    // Backfill replays carry the record's historical timestamp — don't
    // fan them out into followers' feeds
    if (isHistoricalEvent(event.addedAt)) {
      console.log(
        `[FEEDS] Skipping historical collection activity event (addedAt: ${event.addedAt.toISOString()}) - cardId: ${event.cardId.getStringValue()}`,
      );
      return ok(undefined);
    }

    const result = await this.addActivityToFeedUseCase.execute({
      type: ActivityTypeEnum.CARD_COLLECTED,
      actorId: event.addedBy.value,
      cardId: event.cardId.getStringValue(),
      collectionIds: [event.collectionId.getStringValue()],
      createdAt: event.addedAt,
    });

    if (result.isErr()) {
      console.error('Failed to add collection activity to feed:', result.error);
      return err(result.error);
    }

    return ok(undefined);
  }
}
