import { Result, ok, err } from '../../../../shared/core/Result';
import { ICardRepository } from '../../domain/ICardRepository';
import { Card } from '../../domain/Card';
import { CardId } from '../../domain/value-objects/CardId';
import { CuratorId } from '../../domain/value-objects/CuratorId';
import { URL } from '../../domain/value-objects/URL';

export class InMemoryCardRepository implements ICardRepository {
  private static instance: InMemoryCardRepository;
  private cards: Map<string, Card> = new Map();
  private shouldFail: boolean = false;
  private shouldFailSave: boolean = false;

  private constructor() {}

  public static getInstance(): InMemoryCardRepository {
    if (!InMemoryCardRepository.instance) {
      InMemoryCardRepository.instance = new InMemoryCardRepository();
    }
    return InMemoryCardRepository.instance;
  }

  private clone(card: Card): Card {
    // Simple clone - in a real implementation you'd want proper deep cloning
    const cardResult = Card.create(
      {
        curatorId: card.props.curatorId,
        type: card.type,
        content: card.content,
        parentCardId: card.parentCardId,
        viaCardId: card.viaCardId,
        url: card.url,
        publishedRecordId: card.publishedRecordId,
        libraryMemberships: card.libraryMemberships,
        libraryCount: card.libraryCount,
        createdAt: card.createdAt,
        updatedAt: card.updatedAt,
      },
      card.id,
    );

    if (cardResult.isErr()) {
      throw new Error(`Failed to clone card: ${cardResult.error.message}`);
    }

    return cardResult.value;
  }

  async findById(id: CardId): Promise<Result<Card | null>> {
    if (this.shouldFail) {
      return err(new Error('Simulated find failure'));
    }
    try {
      const card = this.cards.get(id.getStringValue());
      return ok(card ? this.clone(card) : null);
    } catch (error) {
      return err(error as Error);
    }
  }

  async findUsersUrlCardByUrl(
    url: URL,
    curatorId: CuratorId,
  ): Promise<Result<Card | null>> {
    try {
      const card = Array.from(this.cards.values()).find(
        (card) =>
          card.type.value === 'URL' &&
          card.url?.value === url.value &&
          card.props.curatorId.equals(curatorId),
      );
      return ok(card ? this.clone(card) : null);
    } catch (error) {
      return err(error as Error);
    }
  }

  async findUsersNoteCardByUrl(
    url: URL,
    curatorId: CuratorId,
  ): Promise<Result<Card | null>> {
    try {
      const card = Array.from(this.cards.values()).find(
        (card) =>
          card.type.value === 'NOTE' &&
          card.url?.value === url.value &&
          card.props.curatorId.equals(curatorId),
      );
      return ok(card ? this.clone(card) : null);
    } catch (error) {
      return err(error as Error);
    }
  }

  async findUsersAnnotationCardsByUrl(
    url: URL,
    curatorId: CuratorId,
  ): Promise<Result<Card[]>> {
    try {
      const matching = Array.from(this.cards.values())
        .filter(
          (card) =>
            card.type.value === 'ANNOTATION' &&
            card.url?.value === url.value &&
            card.props.curatorId.equals(curatorId),
        )
        .map((card) => this.clone(card));
      return ok(matching);
    } catch (error) {
      return err(error as Error);
    }
  }

  async saveUrlCardIfAbsent(card: Card): Promise<Result<Card>> {
    const existing = Array.from(this.cards.values()).find(
      (stored) =>
        stored.isUrlCard &&
        stored.curatorId.equals(card.curatorId) &&
        stored.url?.value === card.url?.value &&
        card.publishedRecordId &&
        stored.publishedRecordId?.uri === card.publishedRecordId.uri &&
        stored.isInLibrary(card.curatorId),
    );
    if (existing) return ok(this.clone(existing));

    const result = await this.save(card);
    return result.isErr() ? err(result.error) : ok(card);
  }

  async save(card: Card): Promise<Result<void>> {
    if (this.shouldFailSave || this.shouldFail) {
      return err(new Error('Simulated save failure'));
    }
    try {
      this.cards.set(card.cardId.getStringValue(), this.clone(card));
      return ok(undefined);
    } catch (error) {
      return err(error as Error);
    }
  }

  async delete(cardId: CardId): Promise<Result<void>> {
    try {
      this.cards.delete(cardId.getStringValue());
      return ok(undefined);
    } catch (error) {
      return err(error as Error);
    }
  }

  setShouldFail(shouldFail: boolean): void {
    this.shouldFail = shouldFail;
  }

  setShouldFailSave(shouldFailSave: boolean): void {
    this.shouldFailSave = shouldFailSave;
  }

  // Helper methods for testing
  public clear(): void {
    this.cards.clear();
    this.shouldFail = false;
    this.shouldFailSave = false;
  }

  public getStoredCard(id: CardId): Card | undefined {
    return this.cards.get(id.getStringValue());
  }

  public getAllCards(): Card[] {
    return Array.from(this.cards.values()).map((card) => this.clone(card));
  }
}
