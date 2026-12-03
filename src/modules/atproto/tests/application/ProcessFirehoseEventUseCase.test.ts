import { ProcessFirehoseEventUseCase } from '../../application/useCases/ProcessFirehoseEventUseCase';
import { InMemoryFirehoseEventDuplicationService } from '../utils/InMemoryFirehoseEventDuplicationService';
import { ok } from '../../../../shared/core/Result';
import { ProcessCardFirehoseEventUseCase } from '../../application/useCases/ProcessCardFirehoseEventUseCase';
import { ProcessCollectionFirehoseEventUseCase } from '../../application/useCases/ProcessCollectionFirehoseEventUseCase';
import { ProcessCollectionLinkFirehoseEventUseCase } from '../../application/useCases/ProcessCollectionLinkFirehoseEventUseCase';
import { ProcessMarginBookmarkFirehoseEventUseCase } from '../../application/useCases/ProcessMarginBookmarkFirehoseEventUseCase';
import { ProcessMarginCollectionFirehoseEventUseCase } from '../../application/useCases/ProcessMarginCollectionFirehoseEventUseCase';
import { ProcessMarginCollectionItemFirehoseEventUseCase } from '../../application/useCases/ProcessMarginCollectionItemFirehoseEventUseCase';
import { ProcessMarginNoteFirehoseEventUseCase } from '../../application/useCases/ProcessMarginNoteFirehoseEventUseCase';
import { ProcessCollectionLinkRemovalFirehoseEventUseCase } from '../../application/useCases/ProcessCollectionLinkRemovalFirehoseEventUseCase';
import { ProcessFollowFirehoseEventUseCase } from '../../application/useCases/ProcessFollowFirehoseEventUseCase';
import { ProcessConnectionFirehoseEventUseCase } from '../../application/useCases/ProcessConnectionFirehoseEventUseCase';
import { EnvironmentConfigService } from '../../../../shared/infrastructure/config/EnvironmentConfigService';
import { InMemoryAtUriResolutionService } from '../../../cards/tests/utils/InMemoryAtUriResolutionService';
import { AddUrlToLibraryUseCase } from '../../../cards/application/useCases/commands/AddUrlToLibraryUseCase';
import { AddAnnotationToLibraryUseCase } from '../../../cards/application/useCases/commands/AddAnnotationToLibraryUseCase';
import { UpdateAnnotationAssociationsUseCase } from '../../../cards/application/useCases/commands/UpdateAnnotationAssociationsUseCase';
import { UpdateUrlCardAssociationsUseCase } from '../../../cards/application/useCases/commands/UpdateUrlCardAssociationsUseCase';
import { RemoveCardFromLibraryUseCase } from '../../../cards/application/useCases/commands/RemoveCardFromLibraryUseCase';
import { CreateCollectionUseCase } from '../../../cards/application/useCases/commands/CreateCollectionUseCase';
import { UpdateCollectionUseCase } from '../../../cards/application/useCases/commands/UpdateCollectionUseCase';
import { DeleteCollectionUseCase } from '../../../cards/application/useCases/commands/DeleteCollectionUseCase';
import { CreateConnectionUseCase } from '../../../cards/application/useCases/commands/CreateConnectionUseCase';
import { UpdateConnectionUseCase } from '../../../cards/application/useCases/commands/UpdateConnectionUseCase';
import { DeleteConnectionUseCase } from '../../../cards/application/useCases/commands/DeleteConnectionUseCase';
import { InMemoryCardRepository } from '../../../cards/tests/utils/InMemoryCardRepository';
import { InMemoryCardQueryRepository } from '../../../cards/tests/utils/InMemoryCardQueryRepository';
import { InMemoryCollectionRepository } from '../../../cards/tests/utils/InMemoryCollectionRepository';
import { InMemoryConnectionRepository } from '../../../cards/tests/utils/InMemoryConnectionRepository';
import { FakeCardPublisher } from '../../../cards/tests/utils/FakeCardPublisher';
import { FakeCollectionPublisher } from '../../../cards/tests/utils/FakeCollectionPublisher';
import { FakeConnectionPublisher } from '../../../cards/tests/utils/FakeConnectionPublisher';
import { FakeMetadataService } from '../../../cards/tests/utils/FakeMetadataService';
import { FakeEventPublisher } from '../../../cards/tests/utils/FakeEventPublisher';
import { CardLibraryService } from '../../../cards/domain/services/CardLibraryService';
import { CardCollectionService } from '../../../cards/domain/services/CardCollectionService';
import { FollowTargetUseCase } from '../../../user/application/useCases/commands/FollowTargetUseCase';
import { UnfollowTargetUseCase } from '../../../user/application/useCases/commands/UnfollowTargetUseCase';
import { InMemoryFollowsRepository } from '../../../user/tests/infrastructure/InMemoryFollowsRepository';
import { InMemoryUserRepository } from '../../../user/tests/infrastructure/InMemoryUserRepository';
import { FakeFollowPublisher } from '../../infrastructure/publishers/FakeFollowPublisher';
import { FakeProfileService } from '../../../cards/tests/utils/FakeProfileService';
import { Record as CardRecord } from '../../infrastructure/lexicon/types/network/cosmik/card';
import { Record as CollectionRecord } from '../../infrastructure/lexicon/types/network/cosmik/collection';
import { Record as CollectionLinkRecord } from '../../infrastructure/lexicon/types/network/cosmik/collectionLink';
import { Record as CollectionLinkRemovalRecord } from '../../infrastructure/lexicon/types/network/cosmik/collectionLinkRemoval';

describe('ProcessFirehoseEventUseCase', () => {
  let useCase: ProcessFirehoseEventUseCase;
  let duplicationService: InMemoryFirehoseEventDuplicationService;
  let configService: EnvironmentConfigService;
  let processCardFirehoseEventUseCase: ProcessCardFirehoseEventUseCase;
  let processCollectionFirehoseEventUseCase: ProcessCollectionFirehoseEventUseCase;
  let processCollectionLinkFirehoseEventUseCase: ProcessCollectionLinkFirehoseEventUseCase;
  let processMarginBookmarkFirehoseEventUseCase: ProcessMarginBookmarkFirehoseEventUseCase;
  let processMarginCollectionFirehoseEventUseCase: ProcessMarginCollectionFirehoseEventUseCase;
  let processMarginCollectionItemFirehoseEventUseCase: ProcessMarginCollectionItemFirehoseEventUseCase;
  let processMarginNoteFirehoseEventUseCase: ProcessMarginNoteFirehoseEventUseCase;
  let processCollectionLinkRemovalFirehoseEventUseCase: ProcessCollectionLinkRemovalFirehoseEventUseCase;
  let processFollowFirehoseEventUseCase: ProcessFollowFirehoseEventUseCase;
  let processConnectionFirehoseEventUseCase: ProcessConnectionFirehoseEventUseCase;

  // Dependencies for real use cases
  let atUriResolutionService: InMemoryAtUriResolutionService;
  let cardRepository: InMemoryCardRepository;
  let cardQueryRepository: InMemoryCardQueryRepository;
  let collectionRepository: InMemoryCollectionRepository;
  let connectionRepository: InMemoryConnectionRepository;
  let cardPublisher: FakeCardPublisher;
  let collectionPublisher: FakeCollectionPublisher;
  let metadataService: FakeMetadataService;
  let eventPublisher: FakeEventPublisher;
  let cardLibraryService: CardLibraryService;
  let cardCollectionService: CardCollectionService;
  let addUrlToLibraryUseCase: AddUrlToLibraryUseCase;
  let addAnnotationToLibraryUseCase: AddAnnotationToLibraryUseCase;
  let updateAnnotationAssociationsUseCase: UpdateAnnotationAssociationsUseCase;
  let updateUrlCardAssociationsUseCase: UpdateUrlCardAssociationsUseCase;
  let removeCardFromLibraryUseCase: RemoveCardFromLibraryUseCase;
  let createCollectionUseCase: CreateCollectionUseCase;
  let updateCollectionUseCase: UpdateCollectionUseCase;
  let deleteCollectionUseCase: DeleteCollectionUseCase;
  let followTargetUseCase: FollowTargetUseCase;
  let unfollowTargetUseCase: UnfollowTargetUseCase;
  let followsRepository: InMemoryFollowsRepository;
  let userRepository: InMemoryUserRepository;
  let followPublisher: FakeFollowPublisher;
  let profileService: FakeProfileService;
  let createConnectionUseCase: CreateConnectionUseCase;
  let updateConnectionUseCase: UpdateConnectionUseCase;
  let deleteConnectionUseCase: DeleteConnectionUseCase;
  let connectionPublisher: FakeConnectionPublisher;

  beforeEach(() => {
    duplicationService = new InMemoryFirehoseEventDuplicationService();
    configService = new EnvironmentConfigService();

    // Set up all the real dependencies
    cardRepository = InMemoryCardRepository.getInstance();
    collectionRepository = InMemoryCollectionRepository.getInstance();
    connectionRepository = InMemoryConnectionRepository.getInstance();
    cardQueryRepository = new InMemoryCardQueryRepository(
      cardRepository,
      collectionRepository,
    );
    cardPublisher = new FakeCardPublisher();
    collectionPublisher = new FakeCollectionPublisher();
    metadataService = new FakeMetadataService();
    eventPublisher = new FakeEventPublisher();

    cardCollectionService = new CardCollectionService(
      collectionRepository,
      collectionPublisher,
      cardRepository,
    );
    cardLibraryService = new CardLibraryService(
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

    // Create use cases for card processing
    addUrlToLibraryUseCase = new AddUrlToLibraryUseCase(
      cardRepository,
      metadataService,
      cardLibraryService,
      cardCollectionService,
      eventPublisher,
    );

    addAnnotationToLibraryUseCase = new AddAnnotationToLibraryUseCase(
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

    updateUrlCardAssociationsUseCase = new UpdateUrlCardAssociationsUseCase(
      cardRepository,
      cardLibraryService,
      cardCollectionService,
      eventPublisher,
    );

    removeCardFromLibraryUseCase = new RemoveCardFromLibraryUseCase(
      cardRepository,
      cardLibraryService,
      eventPublisher,
    );

    // Create use cases for collection processing
    createCollectionUseCase = new CreateCollectionUseCase(
      collectionRepository,
      collectionPublisher,
      new FakeEventPublisher(),
    );

    updateCollectionUseCase = new UpdateCollectionUseCase(
      collectionRepository,
      collectionPublisher,
      new FakeEventPublisher(),
    );

    deleteCollectionUseCase = new DeleteCollectionUseCase(
      collectionRepository,
      collectionPublisher,
    );

    // Create real use case instances
    processCardFirehoseEventUseCase = new ProcessCardFirehoseEventUseCase(
      atUriResolutionService,
      addUrlToLibraryUseCase,
      updateUrlCardAssociationsUseCase,
      removeCardFromLibraryUseCase,
      cardRepository,
    );

    processCollectionFirehoseEventUseCase =
      new ProcessCollectionFirehoseEventUseCase(
        atUriResolutionService,
        createCollectionUseCase,
        updateCollectionUseCase,
        deleteCollectionUseCase,
      );

    processCollectionLinkFirehoseEventUseCase =
      new ProcessCollectionLinkFirehoseEventUseCase(
        atUriResolutionService,
        cardRepository,
        updateUrlCardAssociationsUseCase,
        updateAnnotationAssociationsUseCase,
      );

    processMarginBookmarkFirehoseEventUseCase =
      new ProcessMarginBookmarkFirehoseEventUseCase(
        atUriResolutionService,
        addUrlToLibraryUseCase,
        removeCardFromLibraryUseCase,
      );

    processMarginCollectionFirehoseEventUseCase =
      new ProcessMarginCollectionFirehoseEventUseCase(
        atUriResolutionService,
        createCollectionUseCase,
        updateCollectionUseCase,
        deleteCollectionUseCase,
      );

    processMarginCollectionItemFirehoseEventUseCase =
      new ProcessMarginCollectionItemFirehoseEventUseCase(
        atUriResolutionService,
        cardRepository,
        updateUrlCardAssociationsUseCase,
        updateAnnotationAssociationsUseCase,
      );
    processMarginNoteFirehoseEventUseCase =
      new ProcessMarginNoteFirehoseEventUseCase(
        atUriResolutionService,
        addUrlToLibraryUseCase,
        addAnnotationToLibraryUseCase,
        updateAnnotationAssociationsUseCase,
        removeCardFromLibraryUseCase,
      );
    processCollectionLinkRemovalFirehoseEventUseCase =
      new ProcessCollectionLinkRemovalFirehoseEventUseCase(
        atUriResolutionService,
        cardRepository,
        updateUrlCardAssociationsUseCase,
        updateAnnotationAssociationsUseCase,
      );

    // Set up follow-related dependencies
    followsRepository = InMemoryFollowsRepository.getInstance();
    userRepository = InMemoryUserRepository.getInstance();
    followPublisher = new FakeFollowPublisher();
    profileService = new FakeProfileService();

    followTargetUseCase = new FollowTargetUseCase(
      followsRepository,
      userRepository,
      collectionRepository,
      followPublisher,
      profileService,
      cardQueryRepository,
      eventPublisher,
    );

    unfollowTargetUseCase = new UnfollowTargetUseCase(
      followsRepository,
      followPublisher,
      profileService,
      eventPublisher,
    );

    processFollowFirehoseEventUseCase = new ProcessFollowFirehoseEventUseCase(
      atUriResolutionService,
      followTargetUseCase,
      unfollowTargetUseCase,
      followsRepository,
      userRepository,
      collectionRepository,
    );

    // Set up connection-related dependencies
    connectionPublisher = new FakeConnectionPublisher();

    // Create stub connection use cases (not fully implemented yet)
    createConnectionUseCase = {
      execute: async () => ok({ connectionId: 'test-connection-id' }),
    } as any;

    updateConnectionUseCase = {
      execute: async () => ok({ connectionId: 'test-connection-id' }),
    } as any;

    deleteConnectionUseCase = {
      execute: async () => ok({ connectionId: 'test-connection-id' }),
    } as any;

    processConnectionFirehoseEventUseCase =
      new ProcessConnectionFirehoseEventUseCase(
        atUriResolutionService,
        createConnectionUseCase,
        updateConnectionUseCase,
        deleteConnectionUseCase,
      );

    useCase = new ProcessFirehoseEventUseCase(
      duplicationService,
      configService,
      processCardFirehoseEventUseCase,
      processCollectionFirehoseEventUseCase,
      processCollectionLinkFirehoseEventUseCase,
      processMarginBookmarkFirehoseEventUseCase,
      processMarginCollectionFirehoseEventUseCase,
      processMarginCollectionItemFirehoseEventUseCase,
      processMarginNoteFirehoseEventUseCase,
      processCollectionLinkRemovalFirehoseEventUseCase,
      processFollowFirehoseEventUseCase,
      processConnectionFirehoseEventUseCase,
    );
  });

  afterEach(() => {
    duplicationService.clear();
    cardRepository.clear();
    collectionRepository.clear();
    cardPublisher.clear();
    collectionPublisher.clear();
    metadataService.clear();
    eventPublisher.clear();
  });

  describe('Event Routing', () => {
    it('should route card events to ProcessCardFirehoseEventUseCase', async () => {
      const collections = configService.getAtProtoCollections();
      const cardRecord: CardRecord = {
        $type: 'network.cosmik.card',
        type: 'URL',
        content: {
          $type: 'network.cosmik.card#urlContent',
          url: 'https://example.com',
        },
      };

      const request = {
        atUri: `at://did:plc:test/${collections.card}/test-card-id`,
        cid: 'test-cid',
        eventType: 'create' as const,
        record: cardRecord,
      };

      const result = await useCase.execute(request);

      expect(result.isOk()).toBe(true);

      // Verify the card was actually created in the repository
      const savedCards = cardRepository.getAllCards();
      expect(savedCards).toHaveLength(1);
      expect(savedCards[0]?.content.type).toBe('URL');
    });

    it('should route collection events to ProcessCollectionFirehoseEventUseCase', async () => {
      const collections = configService.getAtProtoCollections();
      const collectionRecord: CollectionRecord = {
        $type: 'network.cosmik.collection',
        name: 'Test Collection',
        accessType: 'CLOSED',
      };

      const request = {
        atUri: `at://did:plc:test/${collections.collection}/test-collection-id`,
        cid: 'test-cid',
        eventType: 'create' as const,
        record: collectionRecord,
      };

      const result = await useCase.execute(request);

      expect(result.isOk()).toBe(true);

      // Verify the collection was actually created in the repository
      const savedCollections = collectionRepository.getAllCollections();
      expect(savedCollections).toHaveLength(1);
      expect(savedCollections[0]?.name.value).toBe('Test Collection');
    });

    it('should route collection link events to ProcessCollectionLinkFirehoseEventUseCase', async () => {
      const collections = configService.getAtProtoCollections();
      const linkRecord: CollectionLinkRecord = {
        $type: 'network.cosmik.collectionLink',
        collection: {
          uri: 'at://did:plc:test/network.cosmik.collection/collection-id',
          cid: 'collection-cid',
        },
        card: {
          uri: 'at://did:plc:test/network.cosmik.card/card-id',
          cid: 'card-cid',
        },
        addedBy: 'did:plc:test',
        addedAt: new Date().toISOString(),
      };

      const request = {
        atUri: `at://did:plc:test/${collections.collectionLink}/test-link-id`,
        cid: 'test-cid',
        eventType: 'create' as const,
        record: linkRecord,
      };

      const result = await useCase.execute(request);

      expect(result.isOk()).toBe(true);
      // Collection link processing will gracefully handle missing referenced entities
      // so we just verify the request was processed without error
    });

    it('should create an annotation card for a highlighting motivation margin note', async () => {
      const noteRecord = {
        $type: 'at.margin.note',
        motivation: 'highlighting',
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
      };

      const request = {
        atUri: 'at://did:plc:test/at.margin.note/note-rkey-1',
        cid: 'test-cid',
        eventType: 'create' as const,
        record: noteRecord,
      };

      const result = await useCase.execute(request);

      expect(result.isOk()).toBe(true);

      const savedCards = cardRepository.getAllCards();
      expect(savedCards).toHaveLength(1);
      expect(savedCards[0]?.content.type).toBe('ANNOTATION');
      expect(savedCards[0]?.url?.value).toBe('https://example.com/article');
      expect(
        savedCards[0]?.content.annotationContent?.selectors[0]
          ?.textQuoteSelector?.exact,
      ).toBe('annotated passage');
    });

    it('should create an annotation card with a note for a commenting motivation margin note', async () => {
      const noteRecord = {
        $type: 'at.margin.note',
        motivation: 'commenting',
        createdAt: new Date().toISOString(),
        target: {
          source: 'https://example.com/article',
          selector: {
            type: 'TextQuoteSelector',
            exact: 'annotated passage',
          },
        },
        body: { value: 'a noted annotation', format: 'text/plain' },
      };

      const request = {
        atUri: 'at://did:plc:test/at.margin.note/note-rkey-2',
        cid: 'test-cid',
        eventType: 'create' as const,
        record: noteRecord,
      };

      const result = await useCase.execute(request);

      expect(result.isOk()).toBe(true);

      const savedCards = cardRepository.getAllCards();
      expect(savedCards).toHaveLength(1);
      expect(savedCards[0]?.content.type).toBe('ANNOTATION');
      expect(savedCards[0]?.content.annotationContent?.note).toBe(
        'a noted annotation',
      );
    });

    it('should route env-suffixed annotation collection records to the same handler', async () => {
      const collections = configService.getAtProtoCollections();
      const noteRecord = {
        $type: collections.annotation,
        motivation: 'highlighting',
        createdAt: new Date().toISOString(),
        target: {
          source: 'https://example.com/article',
          selector: {
            type: 'TextQuoteSelector',
            exact: 'annotated passage',
          },
        },
      };

      const request = {
        atUri: `at://did:plc:test/${collections.annotation}/note-rkey-3`,
        cid: 'test-cid',
        eventType: 'create' as const,
        record: noteRecord,
      };

      const result = await useCase.execute(request);

      expect(result.isOk()).toBe(true);

      const savedCards = cardRepository.getAllCards();
      expect(savedCards).toHaveLength(1);
      expect(savedCards[0]?.content.type).toBe('ANNOTATION');
    });

    it('should skip margin notes without a TextQuoteSelector', async () => {
      const noteRecord = {
        $type: 'at.margin.note',
        motivation: 'highlighting',
        createdAt: new Date().toISOString(),
        target: {
          source: 'https://example.com/article',
          selector: {
            type: 'TextPositionSelector',
            start: 10,
            end: 25,
          },
        },
      };

      const request = {
        atUri: 'at://did:plc:test/at.margin.note/note-rkey-4',
        cid: 'test-cid',
        eventType: 'create' as const,
        record: noteRecord,
      };

      const result = await useCase.execute(request);

      expect(result.isOk()).toBe(true);
      expect(cardRepository.getAllCards()).toHaveLength(0);
    });

    it('should not duplicate when a card already exists for the AT URI (self-echo)', async () => {
      const noteRecord = {
        $type: 'at.margin.note',
        motivation: 'highlighting',
        createdAt: new Date().toISOString(),
        target: {
          source: 'https://example.com/article',
          selector: {
            type: 'TextQuoteSelector',
            exact: 'annotated passage',
          },
        },
      };

      const first = await useCase.execute({
        atUri: 'at://did:plc:test/at.margin.note/note-rkey-5',
        cid: 'test-cid-1',
        eventType: 'create',
        record: noteRecord,
      });
      expect(first.isOk()).toBe(true);
      expect(cardRepository.getAllCards()).toHaveLength(1);

      // Same URI arriving again (e.g. our own app's write echoed back with a
      // different cid) must not create a second annotation card
      const second = await processMarginNoteFirehoseEventUseCase.execute({
        atUri: 'at://did:plc:test/at.margin.note/note-rkey-5',
        cid: 'test-cid-2',
        eventType: 'create',
        record: noteRecord,
      });

      expect(second.isOk()).toBe(true);
      expect(cardRepository.getAllCards()).toHaveLength(1);
    });

    it('should still create a URL card for a bookmarking motivation margin note', async () => {
      const noteRecord = {
        $type: 'at.margin.note',
        motivation: 'bookmarking',
        createdAt: new Date().toISOString(),
        target: {
          source: 'https://example.com/bookmarked',
        },
      };

      const request = {
        atUri: 'at://did:plc:test/at.margin.note/note-rkey-6',
        cid: 'test-cid',
        eventType: 'create' as const,
        record: noteRecord,
      };

      const result = await useCase.execute(request);

      expect(result.isOk()).toBe(true);

      const savedCards = cardRepository.getAllCards();
      expect(savedCards).toHaveLength(1);
      expect(savedCards[0]?.content.type).toBe('URL');
    });

    it('should update the note when an annotation margin note is updated', async () => {
      const baseRecord = {
        $type: 'at.margin.note',
        motivation: 'commenting',
        createdAt: new Date().toISOString(),
        target: {
          source: 'https://example.com/article',
          selector: {
            type: 'TextQuoteSelector',
            exact: 'annotated passage',
          },
        },
        body: { value: 'original note', format: 'text/plain' },
      };

      const createResult = await useCase.execute({
        atUri: 'at://did:plc:test/at.margin.note/note-rkey-7',
        cid: 'test-cid-1',
        eventType: 'create',
        record: baseRecord,
      });
      expect(createResult.isOk()).toBe(true);
      expect(cardRepository.getAllCards()).toHaveLength(1);
      expect(
        cardRepository.getAllCards()[0]?.content.annotationContent?.note,
      ).toBe('original note');

      const updateResult = await useCase.execute({
        atUri: 'at://did:plc:test/at.margin.note/note-rkey-7',
        cid: 'test-cid-2',
        eventType: 'update',
        record: {
          ...baseRecord,
          modifiedAt: new Date().toISOString(),
          body: { value: 'edited note', format: 'text/plain' },
        },
      });

      expect(updateResult.isOk()).toBe(true);
      expect(cardRepository.getAllCards()).toHaveLength(1);
      expect(
        cardRepository.getAllCards()[0]?.content.annotationContent?.note,
      ).toBe('edited note');
    });

    it('should clear the note when an updated annotation margin note has no body', async () => {
      const baseRecord = {
        $type: 'at.margin.note',
        motivation: 'commenting',
        createdAt: new Date().toISOString(),
        target: {
          source: 'https://example.com/article',
          selector: {
            type: 'TextQuoteSelector',
            exact: 'annotated passage',
          },
        },
        body: { value: 'original note', format: 'text/plain' },
      };

      const createResult = await useCase.execute({
        atUri: 'at://did:plc:test/at.margin.note/note-rkey-8',
        cid: 'test-cid-1',
        eventType: 'create',
        record: baseRecord,
      });
      expect(createResult.isOk()).toBe(true);

      const updateResult = await useCase.execute({
        atUri: 'at://did:plc:test/at.margin.note/note-rkey-8',
        cid: 'test-cid-2',
        eventType: 'update',
        record: {
          ...baseRecord,
          // Clearing the note flips the record to 'highlighting' — body absent
          motivation: 'highlighting',
          body: undefined,
          modifiedAt: new Date().toISOString(),
        },
      });

      expect(updateResult.isOk()).toBe(true);
      const savedCard = cardRepository.getAllCards()[0];
      expect(savedCard?.content.annotationContent?.note).toBeUndefined();
      // Selectors are carried over unchanged
      expect(
        savedCard?.content.annotationContent?.selectors[0]?.textQuoteSelector
          ?.exact,
      ).toBe('annotated passage');
    });

    it('should delete the annotation card when the note record is deleted', async () => {
      const noteRecord = {
        $type: 'at.margin.note',
        motivation: 'highlighting',
        createdAt: new Date().toISOString(),
        target: {
          source: 'https://example.com/article',
          selector: {
            type: 'TextQuoteSelector',
            exact: 'annotated passage',
          },
        },
      };

      const createResult = await useCase.execute({
        atUri: 'at://did:plc:test/at.margin.note/note-rkey-9',
        cid: 'test-cid-1',
        eventType: 'create',
        record: noteRecord,
      });
      expect(createResult.isOk()).toBe(true);
      expect(cardRepository.getAllCards()).toHaveLength(1);

      const deleteResult = await useCase.execute({
        atUri: 'at://did:plc:test/at.margin.note/note-rkey-9',
        cid: null,
        eventType: 'delete',
      });

      expect(deleteResult.isOk()).toBe(true);
      expect(cardRepository.getAllCards()).toHaveLength(0);
    });

    it('should add an annotation card to a collection via a collection link event', async () => {
      const collections = configService.getAtProtoCollections();

      // Create the annotation card via a margin note event
      const noteRecord = {
        $type: 'at.margin.note',
        motivation: 'highlighting',
        createdAt: new Date().toISOString(),
        target: {
          source: 'https://example.com/article',
          selector: {
            type: 'TextQuoteSelector',
            exact: 'annotated passage',
          },
        },
      };
      const annotationUri = 'at://did:plc:test/at.margin.note/note-rkey-10';
      const createCardResult = await useCase.execute({
        atUri: annotationUri,
        cid: 'note-cid',
        eventType: 'create',
        record: noteRecord,
      });
      expect(createCardResult.isOk()).toBe(true);

      // Create the collection via a collection event
      const collectionUri = `at://did:plc:test/${collections.collection}/annotation-target-collection`;
      const createCollectionResult = await useCase.execute({
        atUri: collectionUri,
        cid: 'collection-cid',
        eventType: 'create',
        record: {
          $type: 'network.cosmik.collection',
          name: 'Annotation Targets',
          accessType: 'CLOSED',
        } as CollectionRecord,
      });
      expect(createCollectionResult.isOk()).toBe(true);

      // Link the annotation card into the collection
      const linkResult = await useCase.execute({
        atUri: `at://did:plc:test/${collections.collectionLink}/3n3qdwpyn6v2c`,
        cid: 'link-cid',
        eventType: 'create',
        record: {
          $type: 'network.cosmik.collectionLink',
          collection: { uri: collectionUri, cid: 'collection-cid' },
          card: { uri: annotationUri, cid: 'note-cid' },
          addedBy: 'did:plc:test',
          addedAt: new Date().toISOString(),
        } as CollectionLinkRecord,
      });

      expect(linkResult.isOk()).toBe(true);
      const savedCollection = collectionRepository.getAllCollections()[0];
      expect(savedCollection?.cardCount).toBe(1);
    });

    it('should remove an annotation card from a collection via a collection link removal event', async () => {
      const collections = configService.getAtProtoCollections();

      // Create the annotation card via a margin note event
      const annotationUri = 'at://did:plc:test/at.margin.note/note-rkey-11';
      const createCardResult = await useCase.execute({
        atUri: annotationUri,
        cid: 'note-cid',
        eventType: 'create',
        record: {
          $type: 'at.margin.note',
          motivation: 'highlighting',
          createdAt: new Date().toISOString(),
          target: {
            source: 'https://example.com/article',
            selector: {
              type: 'TextQuoteSelector',
              exact: 'annotated passage',
            },
          },
        },
      });
      expect(createCardResult.isOk()).toBe(true);

      // Create the collection and link the annotation into it
      const collectionUri = `at://did:plc:test/${collections.collection}/removal-target-collection`;
      const createCollectionResult = await useCase.execute({
        atUri: collectionUri,
        cid: 'collection-cid',
        eventType: 'create',
        record: {
          $type: 'network.cosmik.collection',
          name: 'Removal Targets',
          accessType: 'CLOSED',
        } as CollectionRecord,
      });
      expect(createCollectionResult.isOk()).toBe(true);

      const linkUri = `at://did:plc:test/${collections.collectionLink}/removal-link-rkey`;
      const linkResult = await useCase.execute({
        atUri: linkUri,
        cid: 'link-cid',
        eventType: 'create',
        record: {
          $type: 'network.cosmik.collectionLink',
          collection: { uri: collectionUri, cid: 'collection-cid' },
          card: { uri: annotationUri, cid: 'note-cid' },
          addedBy: 'did:plc:test',
          addedAt: new Date().toISOString(),
        } as CollectionLinkRecord,
      });
      expect(linkResult.isOk()).toBe(true);
      expect(collectionRepository.getAllCollections()[0]?.cardCount).toBe(1);

      // Remove the annotation via a collectionLinkRemoval record
      const removalResult = await useCase.execute({
        atUri: `at://did:plc:test/${collections.collectionLinkRemoval}/removal-rkey`,
        cid: 'removal-cid',
        eventType: 'create',
        record: {
          $type: 'network.cosmik.collectionLinkRemoval',
          collection: { uri: collectionUri, cid: 'collection-cid' },
          removedLink: { uri: linkUri, cid: 'link-cid' },
          removedAt: new Date().toISOString(),
        } as CollectionLinkRemovalRecord,
      });

      expect(removalResult.isOk()).toBe(true);
      expect(collectionRepository.getAllCollections()[0]?.cardCount).toBe(0);
    });

    it('should handle unknown collection types', async () => {
      const request = {
        atUri: 'at://did:plc:test/unknown.collection.type/test-id',
        cid: 'test-cid',
        eventType: 'create' as const,
        record: {} as any,
      };

      const result = await useCase.execute(request);

      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error.message).toContain('Unknown collection type');
      }
      // No specific side effects to verify for unknown collection types
    });
  });

  describe('Duplicate Detection', () => {
    it('should skip processing duplicate events', async () => {
      const collections = configService.getAtProtoCollections();
      const atUri = `at://did:plc:test/${collections.card}/test-card-id`;
      const cid = 'test-cid';
      const eventType = 'create';

      // Mark event as already processed
      await duplicationService.markEventAsProcessed(atUri, cid, eventType);

      const request = {
        atUri,
        cid,
        eventType: eventType as 'create',
        record: {
          $type: 'network.cosmik.card',
          type: 'URL',
          content: {
            $type: 'network.cosmik.card#urlContent',
            url: 'https://example.com',
          },
        } as CardRecord,
      };

      const result = await useCase.execute(request);

      expect(result.isOk()).toBe(true);
      // Event was marked as duplicate, so no processing should occur
      expect(cardRepository.getAllCards()).toHaveLength(0);
    });

    it('should process non-duplicate events', async () => {
      const collections = configService.getAtProtoCollections();
      const request = {
        atUri: `at://did:plc:test/${collections.card}/test-card-id`,
        cid: 'test-cid',
        eventType: 'create' as const,
        record: {
          $type: 'network.cosmik.card',
          type: 'URL',
          content: {
            $type: 'network.cosmik.card#urlContent',
            url: 'https://example.com',
          },
        } as CardRecord,
      };

      const result = await useCase.execute(request);

      expect(result.isOk()).toBe(true);

      // Verify the card was actually created
      const savedCards = cardRepository.getAllCards();
      expect(savedCards).toHaveLength(1);
    });

    it('should handle duplication service errors', async () => {
      // Configure duplication service to fail
      duplicationService.setShouldFail(true);

      const collections = configService.getAtProtoCollections();
      const request = {
        atUri: `at://did:plc:test/${collections.card}/test-card-id`,
        cid: 'test-cid',
        eventType: 'create' as const,
        record: {
          $type: 'network.cosmik.card',
          type: 'URL',
          content: {
            $type: 'network.cosmik.card#urlContent',
            url: 'https://example.com',
          },
        } as CardRecord,
      };

      const result = await useCase.execute(request);

      expect(result.isErr()).toBe(true);

      // No processing should have occurred
      expect(cardRepository.getAllCards()).toHaveLength(0);
    });
  });

  describe('AT URI Validation', () => {
    it('should handle invalid AT URI format', async () => {
      const request = {
        atUri: 'invalid-uri-format',
        cid: 'test-cid',
        eventType: 'create' as const,
        record: {} as any,
      };

      const result = await useCase.execute(request);

      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error.message).toContain('Invalid AT URI');
      }

      // No processing should have occurred
      expect(cardRepository.getAllCards()).toHaveLength(0);
      expect(collectionRepository.getAllCollections()).toHaveLength(0);
    });

    it('should handle malformed AT URI', async () => {
      const request = {
        atUri: 'at://did:plc:test', // Missing collection and rkey
        cid: 'test-cid',
        eventType: 'create' as const,
        record: {} as any,
      };

      const result = await useCase.execute(request);

      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error.message).toContain('Invalid AT URI');
      }
    });
  });

  describe('Event Types', () => {
    it('should handle create events', async () => {
      const collections = configService.getAtProtoCollections();
      const request = {
        atUri: `at://did:plc:test/${collections.card}/test-card-id`,
        cid: 'test-cid',
        eventType: 'create' as const,
        record: {
          $type: 'network.cosmik.card',
          type: 'URL',
          content: {
            $type: 'network.cosmik.card#urlContent',
            url: 'https://example.com',
          },
        } as CardRecord,
      };

      const result = await useCase.execute(request);

      expect(result.isOk()).toBe(true);

      // Verify the card was created
      const savedCards = cardRepository.getAllCards();
      expect(savedCards).toHaveLength(1);
    });

    it('should handle update events', async () => {
      const collections = configService.getAtProtoCollections();
      const request = {
        atUri: `at://did:plc:test/${collections.collection}/test-collection-id`,
        cid: 'test-cid',
        eventType: 'update' as const,
        record: {
          $type: 'network.cosmik.collection',
          name: 'Updated Collection',
          accessType: 'OPEN',
        } as CollectionRecord,
      };

      const result = await useCase.execute(request);

      expect(result.isOk()).toBe(true);

      // Verify the collection wasnt updated since it didn't exist before
      const savedCollections = collectionRepository.getAllCollections();
      expect(savedCollections).toHaveLength(0);
    });

    it('should handle delete events', async () => {
      const collections = configService.getAtProtoCollections();
      const request = {
        atUri: `at://did:plc:test/${collections.collectionLink}/test-link-id`,
        cid: null, // CID can be null for delete events
        eventType: 'delete' as const,
      };

      const result = await useCase.execute(request);

      expect(result.isOk()).toBe(true);
      // Collection link processing handles missing entities gracefully
    });
  });

  describe('Error Handling', () => {
    it('should handle metadata service failures gracefully', async () => {
      const collections = configService.getAtProtoCollections();

      // Configure metadata service to fail
      metadataService.setShouldFail(true);

      const request = {
        atUri: `at://did:plc:test/${collections.card}/test-card-id`,
        cid: 'test-cid',
        eventType: 'create' as const,
        record: {
          $type: 'network.cosmik.card',
          type: 'URL',
          content: {
            $type: 'network.cosmik.card#urlContent',
            url: 'https://example.com',
          },
        } as CardRecord,
      };

      const result = await useCase.execute(request);

      // The card processor handles metadata failures gracefully
      expect(result.isOk()).toBe(true);

      expect(cardRepository.getAllCards()).toHaveLength(1);
    });

    it('should handle publisher failures gracefully', async () => {
      const collections = configService.getAtProtoCollections();

      // Configure collection publisher to fail
      collectionPublisher.setShouldFail(true);

      const request = {
        atUri: `at://did:plc:test/${collections.collection}/test-collection-id`,
        cid: 'test-cid',
        eventType: 'create' as const,
        record: {
          $type: 'network.cosmik.collection',
          name: 'Test Collection',
          accessType: 'CLOSED',
        } as CollectionRecord,
      };

      const result = await useCase.execute(request);

      // The collection processor handles publisher failures gracefully
      expect(result.isOk()).toBe(true);

      // Collection should still be saved even if publishing fails
      expect(collectionRepository.getAllCollections()).toHaveLength(1);
    });
  });
});
