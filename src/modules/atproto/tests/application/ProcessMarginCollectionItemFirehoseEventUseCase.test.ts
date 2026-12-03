import { ProcessMarginCollectionItemFirehoseEventUseCase } from '../../application/useCases/ProcessMarginCollectionItemFirehoseEventUseCase';
import { InMemoryAtUriResolutionService } from '../../../cards/tests/utils/InMemoryAtUriResolutionService';
import { InMemoryCardRepository } from '../../../cards/tests/utils/InMemoryCardRepository';
import { InMemoryCardQueryRepository } from '../../../cards/tests/utils/InMemoryCardQueryRepository';
import { InMemoryCollectionRepository } from '../../../cards/tests/utils/InMemoryCollectionRepository';
import { InMemoryConnectionRepository } from '../../../cards/tests/utils/InMemoryConnectionRepository';
import { FakeCardPublisher } from '../../../cards/tests/utils/FakeCardPublisher';
import { FakeCollectionPublisher } from '../../../cards/tests/utils/FakeCollectionPublisher';
import { FakeEventPublisher } from '../../../cards/tests/utils/FakeEventPublisher';
import { CardLibraryService } from '../../../cards/domain/services/CardLibraryService';
import { CardCollectionService } from '../../../cards/domain/services/CardCollectionService';
import { AddAnnotationToLibraryUseCase } from '../../../cards/application/useCases/commands/AddAnnotationToLibraryUseCase';
import { AddUrlToLibraryUseCase } from '../../../cards/application/useCases/commands/AddUrlToLibraryUseCase';
import { FakeMetadataService } from '../../../cards/tests/utils/FakeMetadataService';
import { UpdateUrlCardAssociationsUseCase } from '../../../cards/application/useCases/commands/UpdateUrlCardAssociationsUseCase';
import { UpdateAnnotationAssociationsUseCase } from '../../../cards/application/useCases/commands/UpdateAnnotationAssociationsUseCase';
import { CreateCollectionUseCase } from '../../../cards/application/useCases/commands/CreateCollectionUseCase';
import { PublishedRecordId } from '../../../cards/domain/value-objects/PublishedRecordId';
import { SelectorTypeEnum } from '../../../cards/domain/value-objects/selectors/SelectorType';

const ITEM_AUTHOR_DID = 'did:plc:itemauthor';
const FOREIGN_DID = 'did:plc:someoneelse';
const COLLECTION_URI = `at://${ITEM_AUTHOR_DID}/at.margin.collection/coll-rkey`;

function makeItemRecord(annotationUri: string): Record<string, unknown> {
  return {
    $type: 'at.margin.collectionItem',
    collection: COLLECTION_URI,
    annotation: annotationUri,
    createdAt: new Date().toISOString(),
  };
}

describe('ProcessMarginCollectionItemFirehoseEventUseCase', () => {
  let useCase: ProcessMarginCollectionItemFirehoseEventUseCase;
  let updateUrlCardAssociationsUseCase: UpdateUrlCardAssociationsUseCase;
  let updateAnnotationAssociationsUseCase: UpdateAnnotationAssociationsUseCase;
  let addAnnotationToLibraryUseCase: AddAnnotationToLibraryUseCase;
  let addUrlToLibraryUseCase: AddUrlToLibraryUseCase;
  let createCollectionUseCase: CreateCollectionUseCase;
  let cardRepository: InMemoryCardRepository;
  let collectionRepository: InMemoryCollectionRepository;

  beforeEach(async () => {
    cardRepository = InMemoryCardRepository.getInstance();
    collectionRepository = InMemoryCollectionRepository.getInstance();
    const connectionRepository = InMemoryConnectionRepository.getInstance();
    const cardQueryRepository = new InMemoryCardQueryRepository(
      cardRepository,
      collectionRepository,
    );
    const eventPublisher = new FakeEventPublisher();
    const collectionPublisher = new FakeCollectionPublisher();

    const cardCollectionService = new CardCollectionService(
      collectionRepository,
      collectionPublisher,
      cardRepository,
    );
    const cardLibraryService = new CardLibraryService(
      cardRepository,
      new FakeCardPublisher(),
      collectionRepository,
      cardCollectionService,
    );

    const atUriResolutionService = new InMemoryAtUriResolutionService(
      collectionRepository,
      cardRepository,
      connectionRepository,
    );

    addAnnotationToLibraryUseCase = new AddAnnotationToLibraryUseCase(
      cardRepository,
      cardLibraryService,
      cardCollectionService,
      eventPublisher,
    );
    addUrlToLibraryUseCase = new AddUrlToLibraryUseCase(
      cardRepository,
      new FakeMetadataService(),
      cardLibraryService,
      cardCollectionService,
      eventPublisher,
    );
    createCollectionUseCase = new CreateCollectionUseCase(
      collectionRepository,
      collectionPublisher,
      new FakeEventPublisher(),
    );
    updateUrlCardAssociationsUseCase = new UpdateUrlCardAssociationsUseCase(
      cardRepository,
      cardLibraryService,
      cardCollectionService,
      eventPublisher,
    );
    updateAnnotationAssociationsUseCase =
      new UpdateAnnotationAssociationsUseCase(
        cardRepository,
        cardLibraryService,
        cardCollectionService,
        eventPublisher,
      );

    useCase = new ProcessMarginCollectionItemFirehoseEventUseCase(
      atUriResolutionService,
      cardRepository,
      updateUrlCardAssociationsUseCase,
      updateAnnotationAssociationsUseCase,
    );

    // The collection always exists and belongs to the item author
    await createCollectionUseCase.execute({
      name: 'Reading list',
      curatorId: ITEM_AUTHOR_DID,
      publishedRecordId: PublishedRecordId.create({
        uri: COLLECTION_URI,
        cid: 'coll-cid',
      }),
      createdAt: new Date(),
    });
  });

  afterEach(() => {
    cardRepository.clear();
    collectionRepository.clear();
  });

  const executeItem = (annotationUri: string) =>
    useCase.execute({
      atUri: `at://${ITEM_AUTHOR_DID}/at.margin.collectionItem/item-rkey`,
      cid: 'item-cid',
      eventType: 'create',
      record: makeItemRecord(annotationUri) as any,
    });

  it('processes an item referencing the item author’s own note', async () => {
    // Mirror the author's own annotation note so it resolves to a card
    const noteUri = `at://${ITEM_AUTHOR_DID}/at.margin.note/note-rkey`;
    const addResult = await addAnnotationToLibraryUseCase.execute({
      url: 'https://example.com/article',
      selectors: [
        {
          type: SelectorTypeEnum.TEXT_QUOTE,
          exact: 'annotated passage',
        },
      ],
      curatorId: ITEM_AUTHOR_DID,
      publishedRecordId: PublishedRecordId.create({
        uri: noteUri,
        cid: 'note-cid',
      }),
      timestamp: new Date(),
    });
    expect(addResult.isOk()).toBe(true);

    // Annotation cards dispatch to the annotation association use case
    const spy = jest.spyOn(updateAnnotationAssociationsUseCase, 'execute');
    const result = await executeItem(noteUri);

    expect(result.isOk()).toBe(true);
    expect(spy).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });

  it('processes an item referencing the item author’s own bookmark', async () => {
    // Mirror the author's own bookmark so it resolves to a card
    const bookmarkUri = `at://${ITEM_AUTHOR_DID}/at.margin.bookmark/bm-rkey`;
    const addResult = await addUrlToLibraryUseCase.execute({
      url: 'https://example.com/bookmarked',
      curatorId: ITEM_AUTHOR_DID,
      publishedRecordId: PublishedRecordId.create({
        uri: bookmarkUri,
        cid: 'bm-cid',
      }),
      timestamp: new Date(),
    });
    expect(addResult.isOk()).toBe(true);

    const spy = jest.spyOn(updateUrlCardAssociationsUseCase, 'execute');
    const result = await executeItem(bookmarkUri);

    expect(result.isOk()).toBe(true);
    expect(spy).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });

  it('skips an item referencing a foreign-authored note, even when mirrored locally', async () => {
    // Mirror the foreign annotation so it WOULD resolve without the guard
    const foreignNoteUri = `at://${FOREIGN_DID}/at.margin.note/note-rkey`;
    const addResult = await addAnnotationToLibraryUseCase.execute({
      url: 'https://example.com/article',
      selectors: [
        {
          type: SelectorTypeEnum.TEXT_QUOTE,
          exact: 'foreign annotated passage',
        },
      ],
      curatorId: FOREIGN_DID,
      publishedRecordId: PublishedRecordId.create({
        uri: foreignNoteUri,
        cid: 'foreign-note-cid',
      }),
      timestamp: new Date(),
    });
    expect(addResult.isOk()).toBe(true);

    const urlSpy = jest.spyOn(updateUrlCardAssociationsUseCase, 'execute');
    const annotationSpy = jest.spyOn(
      updateAnnotationAssociationsUseCase,
      'execute',
    );
    const result = await executeItem(foreignNoteUri);

    expect(result.isOk()).toBe(true);
    // Skipped before any association work — the referenced note's DID
    // differs from the item author's DID
    expect(urlSpy).not.toHaveBeenCalled();
    expect(annotationSpy).not.toHaveBeenCalled();
    urlSpy.mockRestore();
    annotationSpy.mockRestore();
  });

  it('skips an item referencing a foreign-authored bookmark', async () => {
    const foreignBookmarkUri = `at://${FOREIGN_DID}/at.margin.bookmark/bm-rkey`;
    const addResult = await addUrlToLibraryUseCase.execute({
      url: 'https://example.com/foreign-bookmarked',
      curatorId: FOREIGN_DID,
      publishedRecordId: PublishedRecordId.create({
        uri: foreignBookmarkUri,
        cid: 'foreign-bm-cid',
      }),
      timestamp: new Date(),
    });
    expect(addResult.isOk()).toBe(true);

    const spy = jest.spyOn(updateUrlCardAssociationsUseCase, 'execute');
    const result = await executeItem(foreignBookmarkUri);

    expect(result.isOk()).toBe(true);
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});
