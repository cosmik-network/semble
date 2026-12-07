import { SyncAnnotationsUseCase } from '../../application/useCases/SyncAnnotationsUseCase';
import { InMemorySyncStatusRepository } from '../infrastructure/InMemorySyncStatusRepository';
import { SyncType } from '../../domain/value-objects/SyncType';
import { DID } from '../../../user/domain/value-objects/DID';
import { EnvironmentConfigService } from '../../../../shared/infrastructure/config/EnvironmentConfigService';
import { FakeAtProtoRepoService } from '../../../atproto/infrastructure/services/FakeAtProtoRepoService';
import { ProcessMarginNoteFirehoseEventUseCase } from '../../../atproto/application/useCases/ProcessMarginNoteFirehoseEventUseCase';
import { ProcessMarginCollectionItemFirehoseEventUseCase } from '../../../atproto/application/useCases/ProcessMarginCollectionItemFirehoseEventUseCase';
import { InMemoryAtUriResolutionService } from '../../../cards/tests/utils/InMemoryAtUriResolutionService';
import { InMemoryCardRepository } from '../../../cards/tests/utils/InMemoryCardRepository';
import { InMemoryCardQueryRepository } from '../../../cards/tests/utils/InMemoryCardQueryRepository';
import { InMemoryCollectionRepository } from '../../../cards/tests/utils/InMemoryCollectionRepository';
import { InMemoryConnectionRepository } from '../../../cards/tests/utils/InMemoryConnectionRepository';
import { FakeCardPublisher } from '../../../cards/tests/utils/FakeCardPublisher';
import { FakeCollectionPublisher } from '../../../cards/tests/utils/FakeCollectionPublisher';
import { FakeMetadataService } from '../../../cards/tests/utils/FakeMetadataService';
import { FakeEventPublisher } from '../../../cards/tests/utils/FakeEventPublisher';
import { CardLibraryService } from '../../../cards/domain/services/CardLibraryService';
import { CardCollectionService } from '../../../cards/domain/services/CardCollectionService';
import { AddUrlToLibraryUseCase } from '../../../cards/application/useCases/commands/AddUrlToLibraryUseCase';
import { AddAnnotationToLibraryUseCase } from '../../../cards/application/useCases/commands/AddAnnotationToLibraryUseCase';
import { UpdateAnnotationAssociationsUseCase } from '../../../cards/application/useCases/commands/UpdateAnnotationAssociationsUseCase';
import { UpdateUrlCardAssociationsUseCase } from '../../../cards/application/useCases/commands/UpdateUrlCardAssociationsUseCase';
import { RemoveCardFromLibraryUseCase } from '../../../cards/application/useCases/commands/RemoveCardFromLibraryUseCase';
import { CreateCollectionUseCase } from '../../../cards/application/useCases/commands/CreateCollectionUseCase';
import { PublishedRecordId } from '../../../cards/domain/value-objects/PublishedRecordId';

const CURATOR_DID = 'did:plc:synctestcurator';

// A margin note record with an annotation motivation
function makeNoteRecord(
  motivation: 'highlighting' | 'commenting',
  overrides: Record<string, unknown> = {},
) {
  return {
    $type: 'at.margin.note',
    motivation,
    createdAt: new Date().toISOString(),
    target: {
      source: 'https://example.com/article',
      selector: {
        type: 'TextQuoteSelector',
        exact: 'annotated passage',
        prefix: 'before the ',
        suffix: ' after it',
      },
    },
    ...(motivation === 'commenting'
      ? { body: { value: 'a noted annotation', format: 'text/plain' } }
      : {}),
    ...overrides,
  };
}

describe('SyncAnnotationsUseCase', () => {
  let useCase: SyncAnnotationsUseCase;
  let syncStatusRepo: InMemorySyncStatusRepository;
  let atProtoRepoService: FakeAtProtoRepoService;
  let configService: EnvironmentConfigService;
  let atUriResolutionService: InMemoryAtUriResolutionService;
  let cardRepository: InMemoryCardRepository;
  let collectionRepository: InMemoryCollectionRepository;
  let createCollectionUseCase: CreateCollectionUseCase;
  let processMarginNoteUseCase: ProcessMarginNoteFirehoseEventUseCase;

  beforeEach(() => {
    syncStatusRepo = InMemorySyncStatusRepository.getInstance();
    syncStatusRepo.clear();
    atProtoRepoService = new FakeAtProtoRepoService();
    configService = new EnvironmentConfigService();

    cardRepository = InMemoryCardRepository.getInstance();
    collectionRepository = InMemoryCollectionRepository.getInstance();
    const connectionRepository = InMemoryConnectionRepository.getInstance();
    const cardQueryRepository = new InMemoryCardQueryRepository(
      cardRepository,
      collectionRepository,
    );
    const cardPublisher = new FakeCardPublisher();
    const collectionPublisher = new FakeCollectionPublisher();
    const metadataService = new FakeMetadataService();
    const eventPublisher = new FakeEventPublisher();

    const cardCollectionService = new CardCollectionService(
      collectionRepository,
      collectionPublisher,
      cardRepository,
    );
    const cardLibraryService = new CardLibraryService(
      cardRepository,
      cardPublisher,
      collectionRepository,
      cardCollectionService,
    );

    atUriResolutionService = new InMemoryAtUriResolutionService(
      collectionRepository,
      cardRepository,
      connectionRepository,
    );

    const addUrlToLibraryUseCase = new AddUrlToLibraryUseCase(
      cardRepository,
      metadataService,
      cardLibraryService,
      cardCollectionService,
      eventPublisher,
    );
    const addAnnotationToLibraryUseCase = new AddAnnotationToLibraryUseCase(
      cardRepository,
      cardLibraryService,
      cardCollectionService,
      eventPublisher,
    );
    const updateAnnotationAssociationsUseCase =
      new UpdateAnnotationAssociationsUseCase(
        cardRepository,
        cardLibraryService,
        cardCollectionService,
        eventPublisher,
      );
    const updateUrlCardAssociationsUseCase =
      new UpdateUrlCardAssociationsUseCase(
        cardRepository,
        cardLibraryService,
        cardCollectionService,
        eventPublisher,
      );
    const removeCardFromLibraryUseCase = new RemoveCardFromLibraryUseCase(
      cardRepository,
      cardLibraryService,
      eventPublisher,
    );
    const createCollection = new CreateCollectionUseCase(
      collectionRepository,
      collectionPublisher,
      new FakeEventPublisher(),
    );

    processMarginNoteUseCase = new ProcessMarginNoteFirehoseEventUseCase(
      atUriResolutionService,
      addUrlToLibraryUseCase,
      addAnnotationToLibraryUseCase,
      updateAnnotationAssociationsUseCase,
      removeCardFromLibraryUseCase,
    );
    const processMarginCollectionItemUseCase =
      new ProcessMarginCollectionItemFirehoseEventUseCase(
        atUriResolutionService,
        cardRepository,
        updateUrlCardAssociationsUseCase,
        updateAnnotationAssociationsUseCase,
      );

    useCase = new SyncAnnotationsUseCase(
      syncStatusRepo,
      atProtoRepoService,
      atUriResolutionService,
      processMarginNoteUseCase,
      processMarginCollectionItemUseCase,
    );

    // Exposed for tests that pre-create collections the account sync would
    // have made (the annotation sync itself doesn't sync collections)
    createCollectionUseCase = createCollection;
  });

  afterEach(() => {
    syncStatusRepo.clear();
    cardRepository.clear();
    collectionRepository.clear();
  });

  const execute = () =>
    useCase.execute({ curatorId: CURATOR_DID, cardId: 'irrelevant' });

  it('creates annotation cards from at.margin.note records with annotation motivations', async () => {
    atProtoRepoService.setRecords(CURATOR_DID, 'at.margin.note', [
      {
        uri: `at://${CURATOR_DID}/at.margin.note/note-highlight`,
        cid: 'cid-highlight',
        value: makeNoteRecord('highlighting'),
      },
      {
        uri: `at://${CURATOR_DID}/at.margin.note/note-comment`,
        cid: 'cid-comment',
        value: makeNoteRecord('commenting'),
      },
    ]);

    const result = await execute();

    expect(result.isOk()).toBe(true);

    const savedCards = cardRepository.getAllCards();
    expect(savedCards).toHaveLength(2);
    expect(savedCards.every((c) => c.content.type === 'ANNOTATION')).toBe(true);

    // Both notes are mirrored with their own AT URI as published record
    const commentCard = savedCards.find(
      (c) => c.content.annotationContent?.note === 'a noted annotation',
    );
    expect(commentCard).toBeDefined();
    expect(commentCard?.publishedRecordId?.uri).toBe(
      `at://${CURATOR_DID}/at.margin.note/note-comment`,
    );

    // The annotations scope is recorded COMPLETED, and no account-scope row
    // is created
    const did = DID.create(CURATOR_DID).unwrap();
    const annotationsStatus = await syncStatusRepo.findByCuratorIdAndSyncType(
      did,
      SyncType.annotations(),
    );
    expect(annotationsStatus.isOk()).toBe(true);
    expect(annotationsStatus.unwrap()?.syncState.isCompleted()).toBe(true);
    const accountStatus = await syncStatusRepo.findByCuratorIdAndSyncType(
      did,
      SyncType.account(),
    );
    expect(accountStatus.isOk()).toBe(true);
    expect(accountStatus.unwrap()).toBeNull();
  });

  it('also syncs the env-suffixed annotation collection outside prod', async () => {
    const collections = configService.getAtProtoCollections();
    // Under jest (NODE_ENV=test) the env-suffixed collection differs from
    // at.margin.note — if this changes, the dual-listing path silently
    // narrows and this test needs updating
    expect(collections.annotation).not.toBe(collections.marginNote);

    atProtoRepoService.setRecords(CURATOR_DID, collections.marginNote, [
      {
        uri: `at://${CURATOR_DID}/${collections.marginNote}/note-margin`,
        cid: 'cid-margin',
        value: makeNoteRecord('highlighting'),
      },
    ]);
    atProtoRepoService.setRecords(CURATOR_DID, collections.annotation, [
      {
        uri: `at://${CURATOR_DID}/${collections.annotation}/note-own`,
        cid: 'cid-own',
        value: makeNoteRecord('commenting'),
      },
    ]);

    const result = await execute();

    expect(result.isOk()).toBe(true);
    const savedCards = cardRepository.getAllCards();
    expect(savedCards).toHaveLength(2);
  });

  it('re-runs collection items to link mirrored notes into collections', async () => {
    // Simulate the account sync having already created the collection
    const collectionUri = `at://${CURATOR_DID}/at.margin.collection/coll-rkey`;
    const noteUri = `at://${CURATOR_DID}/at.margin.note/note-link`;
    await createCollectionUseCase.execute({
      name: 'Reading list',
      curatorId: CURATOR_DID,
      publishedRecordId: PublishedRecordId.create({
        uri: collectionUri,
        cid: 'coll-cid',
      }),
      createdAt: new Date(),
    });

    atProtoRepoService.setRecords(CURATOR_DID, 'at.margin.note', [
      {
        uri: noteUri,
        cid: 'note-cid',
        value: makeNoteRecord('highlighting'),
      },
    ]);
    atProtoRepoService.setRecords(CURATOR_DID, 'at.margin.collectionItem', [
      {
        uri: `at://${CURATOR_DID}/at.margin.collectionItem/item-rkey`,
        cid: 'item-cid',
        value: {
          $type: 'at.margin.collectionItem',
          collection: collectionUri,
          annotation: noteUri,
          createdAt: new Date().toISOString(),
        },
      },
    ]);

    const result = await execute();

    expect(result.isOk()).toBe(true);

    const savedCards = cardRepository.getAllCards();
    expect(savedCards).toHaveLength(1);
    const annotationCard = savedCards[0];
    expect(annotationCard?.content.type).toBe('ANNOTATION');

    // The item re-run linked the annotation card into its collection
    const containingCollections = await collectionRepository.findByCardId(
      annotationCard!.cardId,
    );
    expect(containingCollections.isOk()).toBe(true);
    const containing = containingCollections.unwrap();
    expect(containing).toHaveLength(1);
    expect(containing[0]?.publishedRecordId?.uri).toBe(collectionUri);
  });

  it('skips collection items referencing a foreign-authored note', async () => {
    const collectionUri = `at://${CURATOR_DID}/at.margin.collection/coll-rkey`;
    const foreignNoteUri = 'at://did:plc:someoneelse/at.margin.note/note-x';
    await createCollectionUseCase.execute({
      name: 'Reading list',
      curatorId: CURATOR_DID,
      publishedRecordId: PublishedRecordId.create({
        uri: collectionUri,
        cid: 'coll-cid',
      }),
      createdAt: new Date(),
    });

    // The foreign note is already mirrored locally (e.g. via jetstream) —
    // without the authorship guard the item re-run would link it into the
    // curator's collection
    const foreignMirror = await processMarginNoteUseCase.execute({
      atUri: foreignNoteUri,
      cid: 'foreign-cid',
      eventType: 'create',
      record: makeNoteRecord('highlighting'),
    });
    expect(foreignMirror.isOk()).toBe(true);

    atProtoRepoService.setRecords(CURATOR_DID, 'at.margin.note', [
      {
        uri: `at://${CURATOR_DID}/at.margin.note/note-own`,
        cid: 'own-cid',
        value: makeNoteRecord('highlighting'),
      },
    ]);
    atProtoRepoService.setRecords(CURATOR_DID, 'at.margin.collectionItem', [
      {
        uri: `at://${CURATOR_DID}/at.margin.collectionItem/item-foreign`,
        cid: 'item-cid',
        value: {
          $type: 'at.margin.collectionItem',
          collection: collectionUri,
          annotation: foreignNoteUri,
          createdAt: new Date().toISOString(),
        },
      },
    ]);

    const result = await execute();

    expect(result.isOk()).toBe(true);

    // The curator's own note was mirrored by the sync (plus the pre-mirrored
    // foreign one), but the foreign-referencing item was skipped — nothing
    // was linked into the collection
    const savedCards = cardRepository.getAllCards();
    expect(savedCards).toHaveLength(2);
    for (const card of savedCards) {
      const containingCollections = await collectionRepository.findByCardId(
        card.cardId,
      );
      expect(containingCollections.isOk()).toBe(true);
      expect(containingCollections.unwrap()).toHaveLength(0);
    }
  });

  it('does not resync when the annotations scope is already completed', async () => {
    atProtoRepoService.setRecords(CURATOR_DID, 'at.margin.note', [
      {
        uri: `at://${CURATOR_DID}/at.margin.note/note-once`,
        cid: 'cid-once',
        value: makeNoteRecord('highlighting'),
      },
    ]);

    await execute();
    expect(cardRepository.getAllCards()).toHaveLength(1);

    // Second run: completed + lastSyncedAt is fresh → skipped entirely
    await execute();
    expect(cardRepository.getAllCards()).toHaveLength(1);

    const did = DID.create(CURATOR_DID).unwrap();
    const annotationsStatus = await syncStatusRepo.findByCuratorIdAndSyncType(
      did,
      SyncType.annotations(),
    );
    expect(annotationsStatus.isOk()).toBe(true);
    expect(annotationsStatus.unwrap()?.recordsProcessed).toBe(1);
  });

  describe('local environment restriction', () => {
    const originalNodeEnv = process.env.NODE_ENV;

    afterEach(() => {
      process.env.NODE_ENV = originalNodeEnv;
      delete process.env.BSKY_DID;
    });

    it('only syncs the BSKY_DID test account in local', async () => {
      process.env.NODE_ENV = 'local';
      process.env.BSKY_DID = 'did:plc:thetestaccount';

      atProtoRepoService.setRecords(CURATOR_DID, 'at.margin.note', [
        {
          uri: `at://${CURATOR_DID}/at.margin.note/note-local`,
          cid: 'cid-local',
          value: makeNoteRecord('highlighting'),
        },
      ]);

      const result = await execute();

      expect(result.isOk()).toBe(true);
      expect(cardRepository.getAllCards()).toHaveLength(0);

      // No status row is created for a non-test account
      const did = DID.create(CURATOR_DID).unwrap();
      const status = await syncStatusRepo.findByCuratorIdAndSyncType(
        did,
        SyncType.annotations(),
      );
      expect(status.isOk()).toBe(true);
      expect(status.unwrap()).toBeNull();
    });
  });
});
