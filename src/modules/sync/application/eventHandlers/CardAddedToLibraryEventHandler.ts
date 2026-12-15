import { CardAddedToLibraryEvent } from '../../../cards/domain/events/CardAddedToLibraryEvent';
import { IEventHandler } from '../../../../shared/application/events/IEventSubscriber';
import { Result } from '../../../../shared/core/Result';
import { SyncAccountDataUseCase } from '../useCases/SyncAccountDataUseCase';
import { SyncAnnotationsUseCase } from '../useCases/SyncAnnotationsUseCase';

export class CardAddedToLibraryEventHandler implements IEventHandler<CardAddedToLibraryEvent> {
  constructor(
    private syncAccountDataUseCase: SyncAccountDataUseCase,
    private syncAnnotationsUseCase: SyncAnnotationsUseCase,
  ) {}

  async handle(event: CardAddedToLibraryEvent): Promise<Result<void>> {
    console.log(
      `[SYNC] Handling CardAddedToLibraryEvent for curator: ${event.curatorId.value}`,
    );

    // Pass the curator ID from the event to the sync use cases.
    // Annotations run after the account sync so items added by the account
    // pass can resolve against freshly mirrored notes. The scopes gate
    // independently, so annotations still run if the account sync errored.
    const accountResult = await this.syncAccountDataUseCase.execute({
      curatorId: event.curatorId.value,
      cardId: event.cardId.getStringValue(),
    });

    const annotationsResult = await this.syncAnnotationsUseCase.execute({
      curatorId: event.curatorId.value,
      cardId: event.cardId.getStringValue(),
    });

    if (accountResult.isErr()) {
      return accountResult;
    }
    return annotationsResult;
  }
}
