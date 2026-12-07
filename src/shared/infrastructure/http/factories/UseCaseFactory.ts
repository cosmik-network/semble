import { InitiateOAuthSignInUseCase } from '../../../../modules/user/application/use-cases/InitiateOAuthSignInUseCase';
import { CompleteOAuthSignInUseCase } from '../../../../modules/user/application/use-cases/CompleteOAuthSignInUseCase';
import { RefreshAccessTokenUseCase } from '../../../../modules/user/application/use-cases/RefreshAccessTokenUseCase';
import { ListApiKeysUseCase } from '../../../../modules/user/application/use-cases/ListApiKeysUseCase';
import { CreateApiKeyUseCase } from '../../../../modules/user/application/use-cases/CreateApiKeyUseCase';
import { UpdateApiKeyUseCase } from '../../../../modules/user/application/use-cases/UpdateApiKeyUseCase';
import { RevokeApiKeyUseCase } from '../../../../modules/user/application/use-cases/RevokeApiKeyUseCase';
import { GetOnboardingStateUseCase } from '../../../../modules/user/application/use-cases/GetOnboardingStateUseCase';
import { UpdateOnboardingStateUseCase } from '../../../../modules/user/application/use-cases/UpdateOnboardingStateUseCase';
import { AddUrlToLibraryUseCase } from '../../../../modules/cards/application/useCases/commands/AddUrlToLibraryUseCase';
import { AddAnnotationToLibraryUseCase } from '../../../../modules/cards/application/useCases/commands/AddAnnotationToLibraryUseCase';
import { UpdateUrlCardMetadataUseCase } from '../../../../modules/cards/application/useCases/commands/UpdateUrlCardMetadataUseCase';
import { UpdateConnectionUrlMetadataUseCase } from '../../../../modules/cards/application/useCases/commands/UpdateConnectionUrlMetadataUseCase';
import { AddCardToLibraryUseCase } from '../../../../modules/cards/application/useCases/commands/AddCardToLibraryUseCase';
import { AddCardToCollectionUseCase } from '../../../../modules/cards/application/useCases/commands/AddCardToCollectionUseCase';
import { UpdateNoteCardUseCase } from '../../../../modules/cards/application/useCases/commands/UpdateNoteCardUseCase';
import { UpdateUrlCardAssociationsUseCase } from '../../../../modules/cards/application/useCases/commands/UpdateUrlCardAssociationsUseCase';
import { UpdateAnnotationAssociationsUseCase } from '../../../../modules/cards/application/useCases/commands/UpdateAnnotationAssociationsUseCase';
import { RemoveCardFromLibraryUseCase } from '../../../../modules/cards/application/useCases/commands/RemoveCardFromLibraryUseCase';
import { RemoveCardFromCollectionUseCase } from '../../../../modules/cards/application/useCases/commands/RemoveCardFromCollectionUseCase';
import { GetUrlMetadataUseCase } from '../../../../modules/cards/application/useCases/queries/GetUrlMetadataUseCase';
import { GetBatchUrlStatsUseCase } from '../../../../modules/cards/application/useCases/queries/GetBatchUrlStatsUseCase';
import { GetUrlCardViewUseCase } from '../../../../modules/cards/application/useCases/queries/GetUrlCardViewUseCase';
import { GetLibrariesForCardUseCase } from '../../../../modules/cards/application/useCases/queries/GetLibrariesForCardUseCase';
import { GetUrlCardsUseCase } from '../../../../modules/cards/application/useCases/queries/GetCardsUseCase';
import { CreateCollectionUseCase } from '../../../../modules/cards/application/useCases/commands/CreateCollectionUseCase';
import { UpdateCollectionUseCase } from '../../../../modules/cards/application/useCases/commands/UpdateCollectionUseCase';
import { DeleteCollectionUseCase } from '../../../../modules/cards/application/useCases/commands/DeleteCollectionUseCase';
import { GetCollectionPageUseCase } from '../../../../modules/cards/application/useCases/queries/GetCollectionPageUseCase';
import { Repositories } from './RepositoryFactory';
import { Services, SharedServices } from './ServiceFactory';
import { GetProfileUseCase } from 'src/modules/cards/application/useCases/queries/GetProfileUseCase';
import { LoginWithAppPasswordUseCase } from 'src/modules/user/application/use-cases/LoginWithAppPasswordUseCase';
import { LogoutUseCase } from 'src/modules/user/application/use-cases/LogoutUseCase';
import { GenerateExtensionTokensUseCase } from 'src/modules/user/application/use-cases/GenerateExtensionTokensUseCase';
import { GetGlobalFeedUseCase } from '../../../../modules/feeds/application/useCases/queries/GetGlobalFeedUseCase';
import { GetGemActivityFeedUseCase } from '../../../../modules/feeds/application/useCases/queries/GetGemActivityFeedUseCase';
import { GetFollowingFeedUseCase } from '../../../../modules/feeds/application/useCases/queries/GetFollowingFeedUseCase';
import { GetBskyFollowingFeedUseCase } from '../../../../modules/feeds/application/useCases/queries/GetBskyFollowingFeedUseCase';
import { AddActivityToFeedUseCase } from '../../../../modules/feeds/application/useCases/commands/AddActivityToFeedUseCase';
import { GetCollectionsUseCase } from 'src/modules/cards/application/useCases/queries/GetCollectionsUseCase';
import { SearchCollectionsUseCase } from 'src/modules/cards/application/useCases/queries/SearchCollectionsUseCase';
import { GetTagsUseCase } from 'src/modules/cards/application/useCases/queries/GetTagsUseCase';
import { GetTaggedItemsUseCase } from 'src/modules/cards/application/useCases/queries/GetTaggedItemsUseCase';
import { GetOpenCollectionsWithContributorUseCase } from 'src/modules/cards/application/useCases/queries/GetOpenCollectionsWithContributorUseCase';
import { GetCollectionPageByAtUriUseCase } from 'src/modules/cards/application/useCases/queries/GetCollectionPageByAtUriUseCase';
import { GetUrlStatusForMyLibraryUseCase } from '../../../../modules/cards/application/useCases/queries/GetUrlStatusForMyLibraryUseCase';
import { GetAnnotationStatusForMyLibraryUseCase } from '../../../../modules/cards/application/useCases/queries/GetAnnotationStatusForMyLibraryUseCase';
import { GetLibrariesForUrlUseCase } from '../../../../modules/cards/application/useCases/queries/GetLibrariesForUrlUseCase';
import { GetCollectionsForUrlUseCase } from '../../../../modules/cards/application/useCases/queries/GetCollectionsForUrlUseCase';
import { GetRecommendedCollectionsForUrlUseCase } from '../../../../modules/cards/application/useCases/queries/GetRecommendedCollectionsForUrlUseCase';
import { GetNoteCardsForUrlUseCase } from '../../../../modules/cards/application/useCases/queries/GetNoteCardsForUrlUseCase';
import { GetConnectionsForUrlUseCase } from '../../../../modules/cards/application/useCases/queries/GetConnectionsForUrlUseCase';
import { GetAnnotationsForUrlUseCase } from '../../../../modules/cards/application/useCases/queries/GetAnnotationsForUrlUseCase';
import { GetAnnotationUseCase } from '../../../../modules/cards/application/useCases/queries/GetAnnotationUseCase';
import { GetNotesForAnnotationUseCase } from '../../../../modules/cards/application/useCases/queries/GetNotesForAnnotationUseCase';
import { GetLibrariesForAnnotationUseCase } from '../../../../modules/cards/application/useCases/queries/GetLibrariesForAnnotationUseCase';
import { GetCollectionsForAnnotationUseCase } from '../../../../modules/cards/application/useCases/queries/GetCollectionsForAnnotationUseCase';
import { GetConnectionsForAnnotationUseCase } from '../../../../modules/cards/application/useCases/queries/GetConnectionsForAnnotationUseCase';
import { GetConnectionsUseCase } from '../../../../modules/cards/application/useCases/queries/GetConnectionsUseCase';
import { IndexUrlForSearchUseCase } from '../../../../modules/search/application/useCases/commands/IndexUrlForSearchUseCase';
import { GetSimilarCardsForUrlUseCase } from '../../../../modules/search/application/useCases/queries/GetSimilarCardsForUrlUseCase';
import { SemanticSearchUrlsUseCase } from '../../../../modules/search/application/useCases/queries/SemanticSearchUrlsUseCase';
import { RecommendedCardsUseCase } from '../../../../modules/search/application/useCases/queries/RecommendedCardsUseCase';
import { RedisFactory } from '../../redis/RedisFactory';
import { CachedUserStatsRepository } from '../../../../modules/user/infrastructure/repositories/CachedUserStatsRepository';
import { RecommendedUsersUseCase } from '../../../../modules/user/application/useCases/queries/RecommendedUsersUseCase';
import { RecommendedCollectionsUseCase } from '../../../../modules/cards/application/useCases/queries/RecommendedCollectionsUseCase';
import { GlobalFeedSeedService } from '../../../../modules/feeds/application/services/GlobalFeedSeedService';
import { SearchBskyPostsForUrlUseCase } from '../../../../modules/search/application/use-cases/SearchBskyPostsForUrlUseCase';
import { SearchAtProtoAccountsUseCase } from '../../../../modules/search/application/use-cases/SearchAtProtoAccountsUseCase';
import { SearchLeafletDocsForUrlUseCase } from '../../../../modules/search/application/use-cases/SearchLeafletDocsForUrlUseCase';
import { PagePartsSearchUseCase } from '../../../../modules/search/application/useCases/queries/PagePartsSearchUseCase';
import { ProcessCardFirehoseEventUseCase } from '../../../../modules/atproto/application/useCases/ProcessCardFirehoseEventUseCase';
import { ProcessCollectionFirehoseEventUseCase } from '../../../../modules/atproto/application/useCases/ProcessCollectionFirehoseEventUseCase';
import { ProcessCollectionLinkFirehoseEventUseCase } from '../../../../modules/atproto/application/useCases/ProcessCollectionLinkFirehoseEventUseCase';
import { ProcessMarginBookmarkFirehoseEventUseCase } from '../../../../modules/atproto/application/useCases/ProcessMarginBookmarkFirehoseEventUseCase';
import { ProcessMarginCollectionFirehoseEventUseCase } from '../../../../modules/atproto/application/useCases/ProcessMarginCollectionFirehoseEventUseCase';
import { ProcessMarginCollectionItemFirehoseEventUseCase } from '../../../../modules/atproto/application/useCases/ProcessMarginCollectionItemFirehoseEventUseCase';
import { ProcessMarginNoteFirehoseEventUseCase } from '../../../../modules/atproto/application/useCases/ProcessMarginNoteFirehoseEventUseCase';
import { ProcessCollectionLinkRemovalFirehoseEventUseCase } from '../../../../modules/atproto/application/useCases/ProcessCollectionLinkRemovalFirehoseEventUseCase';
import { ProcessFollowFirehoseEventUseCase } from '../../../../modules/atproto/application/useCases/ProcessFollowFirehoseEventUseCase';
import { ProcessConnectionFirehoseEventUseCase } from '../../../../modules/atproto/application/useCases/ProcessConnectionFirehoseEventUseCase';
import { CreateConnectionUseCase } from '../../../../modules/cards/application/useCases/commands/CreateConnectionUseCase';
import { UpdateConnectionUseCase } from '../../../../modules/cards/application/useCases/commands/UpdateConnectionUseCase';
import { DeleteConnectionUseCase } from '../../../../modules/cards/application/useCases/commands/DeleteConnectionUseCase';
import { GetMyNotificationsUseCase } from '../../../../modules/notifications/application/useCases/queries/GetMyNotificationsUseCase';
import { GetUnreadNotificationCountUseCase } from '../../../../modules/notifications/application/useCases/queries/GetUnreadNotificationCountUseCase';
import { MarkNotificationsAsReadUseCase } from '../../../../modules/notifications/application/useCases/commands/MarkNotificationsAsReadUseCase';
import { MarkAllNotificationsAsReadUseCase } from '../../../../modules/notifications/application/useCases/commands/MarkAllNotificationsAsReadUseCase';
import { CreateNotificationUseCase } from '../../../../modules/notifications/application/useCases/commands/CreateNotificationUseCase';
import { SyncAccountDataUseCase } from '../../../../modules/sync/application/useCases/SyncAccountDataUseCase';
import { SyncAnnotationsUseCase } from '../../../../modules/sync/application/useCases/SyncAnnotationsUseCase';
import { FollowTargetUseCase } from '../../../../modules/user/application/useCases/commands/FollowTargetUseCase';
import { FollowManyUsersUseCase } from '../../../../modules/user/application/useCases/commands/FollowManyUsersUseCase';
import { GetBskyFollowedSembleUsersUseCase } from '../../../../modules/user/application/useCases/queries/GetBskyFollowedSembleUsersUseCase';
import { UnfollowTargetUseCase } from '../../../../modules/user/application/useCases/commands/UnfollowTargetUseCase';
import { SubscribeToTargetUseCase } from '../../../../modules/user/application/useCases/commands/SubscribeToTargetUseCase';
import { UnsubscribeFromTargetUseCase } from '../../../../modules/user/application/useCases/commands/UnsubscribeFromTargetUseCase';
import { UpdateSubscriptionUseCase } from '../../../../modules/user/application/useCases/commands/UpdateSubscriptionUseCase';
import { GetMySubscriptionsUseCase } from '../../../../modules/user/application/useCases/queries/GetMySubscriptionsUseCase';
import { GetFollowingUsersUseCase } from '../../../../modules/user/application/useCases/queries/GetFollowingUsersUseCase';
import { GetFollowersUseCase } from '../../../../modules/user/application/useCases/queries/GetFollowersUseCase';
import { GetFollowingCollectionsUseCase } from '../../../../modules/user/application/useCases/queries/GetFollowingCollectionsUseCase';
import { GetCollectionFollowersUseCase } from '../../../../modules/user/application/useCases/queries/GetCollectionFollowersUseCase';
import { GetFollowingCountUseCase } from '../../../../modules/user/application/useCases/queries/GetFollowingCountUseCase';
import { GetFollowersCountUseCase } from '../../../../modules/user/application/useCases/queries/GetFollowersCountUseCase';
import { GetFollowingCollectionsCountUseCase } from '../../../../modules/user/application/useCases/queries/GetFollowingCollectionsCountUseCase';
import { GetCollectionFollowersCountUseCase } from '../../../../modules/user/application/useCases/queries/GetCollectionFollowersCountUseCase';
import { GetUserStatsUseCase } from '../../../../modules/user/application/useCases/queries/GetUserStatsUseCase';
import { GetCollectionContributorsUseCase } from '../../../../modules/cards/application/useCases/queries/GetCollectionContributorsUseCase';
import { SearchUrlsUseCase } from '../../../../modules/cards/application/useCases/queries/SearchUrlsUseCase';
import { IndexAnnotationForSearchUseCase } from '../../../../modules/search/application/useCases/commands/IndexAnnotationForSearchUseCase';
import { DeleteAnnotationFromSearchUseCase } from '../../../../modules/search/application/useCases/commands/DeleteAnnotationFromSearchUseCase';
import { GetGraphDataUseCase } from '../../../../modules/cards/application/useCases/queries/GetGraphDataUseCase';
import { GetUrlSubGraphUseCase } from '../../../../modules/cards/application/useCases/queries/GetUrlSubGraphUseCase';

export interface WorkerUseCases {
  addActivityToFeedUseCase: AddActivityToFeedUseCase;
  indexUrlForSearchUseCase: IndexUrlForSearchUseCase;
  indexAnnotationForSearchUseCase: IndexAnnotationForSearchUseCase;
  deleteAnnotationFromSearchUseCase: DeleteAnnotationFromSearchUseCase;
  createNotificationUseCase: CreateNotificationUseCase;
  syncAccountDataUseCase: SyncAccountDataUseCase;
  syncAnnotationsUseCase: SyncAnnotationsUseCase;
  // Firehose-specific use cases
  addUrlToLibraryUseCase: AddUrlToLibraryUseCase;
  updateUrlCardMetadataUseCase: UpdateUrlCardMetadataUseCase;
  updateConnectionUrlMetadataUseCase: UpdateConnectionUrlMetadataUseCase;
  updateUrlCardAssociationsUseCase: UpdateUrlCardAssociationsUseCase;
  removeCardFromLibraryUseCase: RemoveCardFromLibraryUseCase;
  createCollectionUseCase: CreateCollectionUseCase;
  updateCollectionUseCase: UpdateCollectionUseCase;
  deleteCollectionUseCase: DeleteCollectionUseCase;
  processCardFirehoseEventUseCase: ProcessCardFirehoseEventUseCase;
  processCollectionFirehoseEventUseCase: ProcessCollectionFirehoseEventUseCase;
  processCollectionLinkFirehoseEventUseCase: ProcessCollectionLinkFirehoseEventUseCase;
  processMarginBookmarkFirehoseEventUseCase: ProcessMarginBookmarkFirehoseEventUseCase;
  processMarginCollectionFirehoseEventUseCase: ProcessMarginCollectionFirehoseEventUseCase;
  processMarginCollectionItemFirehoseEventUseCase: ProcessMarginCollectionItemFirehoseEventUseCase;
  processMarginNoteFirehoseEventUseCase: ProcessMarginNoteFirehoseEventUseCase;
  processCollectionLinkRemovalFirehoseEventUseCase: ProcessCollectionLinkRemovalFirehoseEventUseCase;
  processFollowFirehoseEventUseCase: ProcessFollowFirehoseEventUseCase;
  processConnectionFirehoseEventUseCase: ProcessConnectionFirehoseEventUseCase;
}

export interface UseCases {
  // User use cases
  loginWithAppPasswordUseCase: LoginWithAppPasswordUseCase;
  logoutUseCase: LogoutUseCase;
  initiateOAuthSignInUseCase: InitiateOAuthSignInUseCase;
  completeOAuthSignInUseCase: CompleteOAuthSignInUseCase;
  getProfileUseCase: GetProfileUseCase;
  refreshAccessTokenUseCase: RefreshAccessTokenUseCase;
  generateExtensionTokensUseCase: GenerateExtensionTokensUseCase;
  listApiKeysUseCase: ListApiKeysUseCase;
  createApiKeyUseCase: CreateApiKeyUseCase;
  updateApiKeyUseCase: UpdateApiKeyUseCase;
  revokeApiKeyUseCase: RevokeApiKeyUseCase;
  getOnboardingStateUseCase: GetOnboardingStateUseCase;
  updateOnboardingStateUseCase: UpdateOnboardingStateUseCase;
  followTargetUseCase: FollowTargetUseCase;
  followManyUsersUseCase: FollowManyUsersUseCase;
  unfollowTargetUseCase: UnfollowTargetUseCase;
  getBskyFollowedSembleUsersUseCase: GetBskyFollowedSembleUsersUseCase;
  subscribeToTargetUseCase: SubscribeToTargetUseCase;
  unsubscribeFromTargetUseCase: UnsubscribeFromTargetUseCase;
  updateSubscriptionUseCase: UpdateSubscriptionUseCase;
  getMySubscriptionsUseCase: GetMySubscriptionsUseCase;
  getFollowingUsersUseCase: GetFollowingUsersUseCase;
  getFollowersUseCase: GetFollowersUseCase;
  getFollowingCollectionsUseCase: GetFollowingCollectionsUseCase;
  getCollectionFollowersUseCase: GetCollectionFollowersUseCase;
  getFollowingCountUseCase: GetFollowingCountUseCase;
  getFollowersCountUseCase: GetFollowersCountUseCase;
  getFollowingCollectionsCountUseCase: GetFollowingCollectionsCountUseCase;
  getCollectionFollowersCountUseCase: GetCollectionFollowersCountUseCase;
  getCollectionContributorsUseCase: GetCollectionContributorsUseCase;
  getUserStatsUseCase: GetUserStatsUseCase;
  // Card use cases
  addUrlToLibraryUseCase: AddUrlToLibraryUseCase;
  addAnnotationToLibraryUseCase: AddAnnotationToLibraryUseCase;
  addCardToLibraryUseCase: AddCardToLibraryUseCase;
  addCardToCollectionUseCase: AddCardToCollectionUseCase;
  updateNoteCardUseCase: UpdateNoteCardUseCase;
  updateUrlCardAssociationsUseCase: UpdateUrlCardAssociationsUseCase;
  updateAnnotationAssociationsUseCase: UpdateAnnotationAssociationsUseCase;
  removeCardFromLibraryUseCase: RemoveCardFromLibraryUseCase;
  removeCardFromCollectionUseCase: RemoveCardFromCollectionUseCase;
  getUrlMetadataUseCase: GetUrlMetadataUseCase;
  getBatchUrlStatsUseCase: GetBatchUrlStatsUseCase;
  getUrlCardViewUseCase: GetUrlCardViewUseCase;
  getLibrariesForCardUseCase: GetLibrariesForCardUseCase;
  getMyUrlCardsUseCase: GetUrlCardsUseCase;
  createCollectionUseCase: CreateCollectionUseCase;
  updateCollectionUseCase: UpdateCollectionUseCase;
  deleteCollectionUseCase: DeleteCollectionUseCase;
  getCollectionPageUseCase: GetCollectionPageUseCase;
  getCollectionPageByAtUriUseCase: GetCollectionPageByAtUriUseCase;
  getCollectionsUseCase: GetCollectionsUseCase;
  searchCollectionsUseCase: SearchCollectionsUseCase;
  getTagsUseCase: GetTagsUseCase;
  getTaggedItemsUseCase: GetTaggedItemsUseCase;
  getOpenCollectionsWithContributorUseCase: GetOpenCollectionsWithContributorUseCase;
  getUrlStatusForMyLibraryUseCase: GetUrlStatusForMyLibraryUseCase;
  getAnnotationStatusForMyLibraryUseCase: GetAnnotationStatusForMyLibraryUseCase;
  getLibrariesForUrlUseCase: GetLibrariesForUrlUseCase;
  getCollectionsForUrlUseCase: GetCollectionsForUrlUseCase;
  getRecommendedCollectionsForUrlUseCase: GetRecommendedCollectionsForUrlUseCase;
  getNoteCardsForUrlUseCase: GetNoteCardsForUrlUseCase;
  getConnectionsForUrlUseCase: GetConnectionsForUrlUseCase;
  getAnnotationsForUrlUseCase: GetAnnotationsForUrlUseCase;
  getAnnotationUseCase: GetAnnotationUseCase;
  getNotesForAnnotationUseCase: GetNotesForAnnotationUseCase;
  getLibrariesForAnnotationUseCase: GetLibrariesForAnnotationUseCase;
  getCollectionsForAnnotationUseCase: GetCollectionsForAnnotationUseCase;
  getConnectionsForAnnotationUseCase: GetConnectionsForAnnotationUseCase;
  // Connection use cases
  getConnectionsUseCase: GetConnectionsUseCase;
  createConnectionUseCase: CreateConnectionUseCase;
  updateConnectionUseCase: UpdateConnectionUseCase;
  deleteConnectionUseCase: DeleteConnectionUseCase;
  // Graph use cases
  getGraphDataUseCase: GetGraphDataUseCase;
  getUrlSubGraphUseCase: GetUrlSubGraphUseCase;
  // Search use cases
  searchUrlsUseCase: SearchUrlsUseCase;
  // Feed use cases
  getGlobalFeedUseCase: GetGlobalFeedUseCase;
  getGemActivityFeedUseCase: GetGemActivityFeedUseCase;
  getFollowingFeedUseCase: GetFollowingFeedUseCase;
  getBskyFollowingFeedUseCase: GetBskyFollowingFeedUseCase;
  addActivityToFeedUseCase: AddActivityToFeedUseCase;
  // Search use cases
  getSimilarCardsForUrlUseCase: GetSimilarCardsForUrlUseCase;
  semanticSearchUrlsUseCase: SemanticSearchUrlsUseCase;
  recommendedCardsUseCase: RecommendedCardsUseCase;
  recommendedUsersUseCase: RecommendedUsersUseCase;
  recommendedCollectionsUseCase: RecommendedCollectionsUseCase;
  searchBskyPostsForUrlUseCase: SearchBskyPostsForUrlUseCase;
  searchAtProtoAccountsUseCase: SearchAtProtoAccountsUseCase;
  searchLeafletDocsForUrlUseCase: SearchLeafletDocsForUrlUseCase;
  pagePartsSearchUseCase: PagePartsSearchUseCase;
  // Notification use cases
  getMyNotificationsUseCase: GetMyNotificationsUseCase;
  getUnreadNotificationCountUseCase: GetUnreadNotificationCountUseCase;
  markNotificationsAsReadUseCase: MarkNotificationsAsReadUseCase;
  markAllNotificationsAsReadUseCase: MarkAllNotificationsAsReadUseCase;
}

export class UseCaseFactory {
  static create(repositories: Repositories, services: Services): UseCases {
    return this.createForWebApp(repositories, services);
  }

  static createForWebApp(
    repositories: Repositories,
    services: Services,
  ): UseCases {
    // Redis connection for caching the recommended-cards ranked set.
    // Skipped under mock persistence (ranking is recomputed per request).
    const recommendedCardsRedis =
      services.configService.shouldUseMockPersistence()
        ? undefined
        : RedisFactory.createConnection(
            services.configService.getRedisConfig(),
          );

    // Supplies seed cards from recent global feed activity to the
    // recommendation use cases when there's no authenticated caller.
    const globalFeedSeedService = new GlobalFeedSeedService(
      repositories.feedRepository,
      repositories.cardQueryRepository,
    );

    const getCollectionPageUseCase = new GetCollectionPageUseCase(
      repositories.collectionRepository,
      repositories.cardQueryRepository,
      services.profileService,
      repositories.followsRepository,
    );

    const searchUrlsUseCase = new SearchUrlsUseCase(
      repositories.cardQueryRepository,
      services.profileService,
    );

    const searchCollectionsUseCase = new SearchCollectionsUseCase(
      repositories.collectionQueryRepository,
      services.profileService,
      services.identityResolutionService,
      repositories.followsRepository,
    );

    const getTagsUseCase = new GetTagsUseCase(repositories.tagQueryRepository);

    const getTaggedItemsUseCase = new GetTaggedItemsUseCase(
      repositories.tagQueryRepository,
      repositories.cardQueryRepository,
      services.profileService,
      services.identityResolutionService,
    );

    const pagePartsSearchUseCase = new PagePartsSearchUseCase(
      searchUrlsUseCase,
      searchCollectionsUseCase,
      repositories.atUriResolutionService,
    );

    return {
      // User use cases
      loginWithAppPasswordUseCase: new LoginWithAppPasswordUseCase(
        services.appPasswordProcessor,
        services.tokenService,
        repositories.userRepository,
        services.userAuthService,
      ),
      logoutUseCase: new LogoutUseCase(services.tokenService),
      initiateOAuthSignInUseCase: new InitiateOAuthSignInUseCase(
        services.oauthProcessor,
      ),
      completeOAuthSignInUseCase: new CompleteOAuthSignInUseCase(
        services.oauthProcessor,
        services.tokenService,
        repositories.userRepository,
        services.userAuthService,
        repositories.userOnboardingRepository,
        services.configService.getAppConfig(),
      ),
      getProfileUseCase: new GetProfileUseCase(
        services.profileService,
        services.identityResolutionService,
        repositories.followsRepository,
        repositories.cardQueryRepository,
        repositories.collectionQueryRepository,
        repositories.connectionQueryRepository,
      ),
      refreshAccessTokenUseCase: new RefreshAccessTokenUseCase(
        services.tokenService,
      ),
      generateExtensionTokensUseCase: new GenerateExtensionTokensUseCase(
        services.tokenService,
      ),
      listApiKeysUseCase: new ListApiKeysUseCase(repositories.apiKeyRepository),
      createApiKeyUseCase: new CreateApiKeyUseCase(
        repositories.apiKeyRepository,
        services.apiKeyService,
      ),
      updateApiKeyUseCase: new UpdateApiKeyUseCase(
        repositories.apiKeyRepository,
      ),
      revokeApiKeyUseCase: new RevokeApiKeyUseCase(
        repositories.apiKeyRepository,
      ),
      getOnboardingStateUseCase: new GetOnboardingStateUseCase(
        repositories.userOnboardingRepository,
      ),
      updateOnboardingStateUseCase: new UpdateOnboardingStateUseCase(
        repositories.userOnboardingRepository,
      ),
      followTargetUseCase: new FollowTargetUseCase(
        repositories.followsRepository,
        repositories.userRepository,
        repositories.collectionRepository,
        services.followPublisher,
        services.profileService,
        repositories.cardQueryRepository,
        services.eventPublisher,
      ),
      followManyUsersUseCase: new FollowManyUsersUseCase(
        repositories.followsRepository,
        services.followPublisher,
        services.eventPublisher,
      ),
      getBskyFollowedSembleUsersUseCase: new GetBskyFollowedSembleUsersUseCase(
        services.bskyFollowsService,
        repositories.followsRepository,
        repositories.cardQueryRepository,
      ),
      unfollowTargetUseCase: new UnfollowTargetUseCase(
        repositories.followsRepository,
        services.followPublisher,
        services.profileService,
        services.eventPublisher,
      ),
      subscribeToTargetUseCase: new SubscribeToTargetUseCase(
        repositories.followsRepository,
      ),
      unsubscribeFromTargetUseCase: new UnsubscribeFromTargetUseCase(
        repositories.followsRepository,
      ),
      updateSubscriptionUseCase: new UpdateSubscriptionUseCase(
        repositories.followsRepository,
      ),
      getMySubscriptionsUseCase: new GetMySubscriptionsUseCase(
        repositories.followsRepository,
        services.profileService,
        repositories.collectionRepository,
      ),
      getFollowingUsersUseCase: new GetFollowingUsersUseCase(
        repositories.followsRepository,
        services.identityResolutionService,
        services.profileService,
      ),
      getFollowersUseCase: new GetFollowersUseCase(
        repositories.followsRepository,
        services.identityResolutionService,
        services.profileService,
      ),
      getFollowingCollectionsUseCase: new GetFollowingCollectionsUseCase(
        repositories.followsRepository,
        services.identityResolutionService,
        services.profileService,
        repositories.collectionRepository,
      ),
      getCollectionFollowersUseCase: new GetCollectionFollowersUseCase(
        repositories.followsRepository,
        services.profileService,
        repositories.collectionRepository,
      ),
      getFollowingCountUseCase: new GetFollowingCountUseCase(
        repositories.followsRepository,
        services.identityResolutionService,
      ),
      getFollowersCountUseCase: new GetFollowersCountUseCase(
        repositories.followsRepository,
        services.identityResolutionService,
      ),
      getFollowingCollectionsCountUseCase:
        new GetFollowingCollectionsCountUseCase(
          repositories.followsRepository,
          services.identityResolutionService,
        ),
      getCollectionFollowersCountUseCase:
        new GetCollectionFollowersCountUseCase(
          repositories.followsRepository,
          repositories.collectionRepository,
        ),
      getCollectionContributorsUseCase: new GetCollectionContributorsUseCase(
        repositories.collectionQueryRepository,
        services.profileService,
        repositories.collectionRepository,
      ),
      getUserStatsUseCase: new GetUserStatsUseCase(
        new CachedUserStatsRepository(
          repositories.userStatsRepository,
          services.statsCache,
        ),
      ),

      // Card use cases
      addUrlToLibraryUseCase: new AddUrlToLibraryUseCase(
        repositories.cardRepository,
        services.metadataService,
        services.cardLibraryService,
        services.cardCollectionService,
        services.eventPublisher,
      ),
      addAnnotationToLibraryUseCase: new AddAnnotationToLibraryUseCase(
        repositories.cardRepository,
        services.cardLibraryService,
        services.cardCollectionService,
        services.eventPublisher,
      ),
      addCardToLibraryUseCase: new AddCardToLibraryUseCase(
        repositories.cardRepository,
        services.cardLibraryService,
        services.cardCollectionService,
      ),
      addCardToCollectionUseCase: new AddCardToCollectionUseCase(
        repositories.cardRepository,
        services.cardCollectionService,
        services.eventPublisher,
      ),
      updateNoteCardUseCase: new UpdateNoteCardUseCase(
        repositories.cardRepository,
        services.cardPublisher,
        services.eventPublisher,
      ),
      updateUrlCardAssociationsUseCase: new UpdateUrlCardAssociationsUseCase(
        repositories.cardRepository,
        services.cardLibraryService,
        services.cardCollectionService,
        services.eventPublisher,
      ),
      updateAnnotationAssociationsUseCase:
        new UpdateAnnotationAssociationsUseCase(
          repositories.cardRepository,
          services.cardLibraryService,
          services.cardCollectionService,
          services.eventPublisher,
        ),
      removeCardFromLibraryUseCase: new RemoveCardFromLibraryUseCase(
        repositories.cardRepository,
        services.cardLibraryService,
        services.eventPublisher,
      ),
      removeCardFromCollectionUseCase: new RemoveCardFromCollectionUseCase(
        repositories.cardRepository,
        services.cardCollectionService,
        services.eventPublisher,
      ),
      getUrlMetadataUseCase: new GetUrlMetadataUseCase(
        services.metadataService,
        repositories.cardQueryRepository,
      ),
      getBatchUrlStatsUseCase: new GetBatchUrlStatsUseCase(
        repositories.cardQueryRepository,
      ),
      getUrlCardViewUseCase: new GetUrlCardViewUseCase(
        repositories.cardQueryRepository,
        services.profileService,
        repositories.collectionRepository,
      ),
      getLibrariesForCardUseCase: new GetLibrariesForCardUseCase(
        repositories.cardQueryRepository,
        services.profileService,
      ),
      getMyUrlCardsUseCase: new GetUrlCardsUseCase(
        repositories.cardQueryRepository,
        services.identityResolutionService,
        services.profileService,
      ),
      createCollectionUseCase: new CreateCollectionUseCase(
        repositories.collectionRepository,
        services.collectionPublisher,
        services.eventPublisher,
      ),
      updateCollectionUseCase: new UpdateCollectionUseCase(
        repositories.collectionRepository,
        services.collectionPublisher,
        services.eventPublisher,
      ),
      deleteCollectionUseCase: new DeleteCollectionUseCase(
        repositories.collectionRepository,
        services.collectionPublisher,
      ),
      getCollectionPageUseCase,
      getCollectionPageByAtUriUseCase: new GetCollectionPageByAtUriUseCase(
        services.identityResolutionService,
        repositories.atUriResolutionService,
        getCollectionPageUseCase,
        services.configService.getAtProtoCollections().collection,
        services.configService.getAtProtoCollections().marginCollection,
      ),
      getCollectionsUseCase: new GetCollectionsUseCase(
        repositories.collectionQueryRepository,
        services.profileService,
        services.identityResolutionService,
        repositories.followsRepository,
      ),
      searchCollectionsUseCase,
      getTagsUseCase,
      getTaggedItemsUseCase,
      getOpenCollectionsWithContributorUseCase:
        new GetOpenCollectionsWithContributorUseCase(
          repositories.collectionQueryRepository,
          services.profileService,
          services.identityResolutionService,
          repositories.followsRepository,
        ),
      getUrlStatusForMyLibraryUseCase: new GetUrlStatusForMyLibraryUseCase(
        repositories.cardRepository,
        repositories.cardQueryRepository,
        repositories.collectionQueryRepository,
        services.profileService,
        repositories.followsRepository,
        services.eventPublisher,
      ),
      getAnnotationStatusForMyLibraryUseCase:
        new GetAnnotationStatusForMyLibraryUseCase(
          repositories.cardRepository,
          repositories.cardQueryRepository,
          repositories.collectionQueryRepository,
          repositories.connectionQueryRepository,
          services.profileService,
          repositories.followsRepository,
          services.eventPublisher,
        ),
      getLibrariesForUrlUseCase: new GetLibrariesForUrlUseCase(
        repositories.cardQueryRepository,
        services.profileService,
      ),
      getCollectionsForUrlUseCase: new GetCollectionsForUrlUseCase(
        repositories.collectionQueryRepository,
        services.profileService,
        repositories.followsRepository,
      ),
      getRecommendedCollectionsForUrlUseCase:
        new GetRecommendedCollectionsForUrlUseCase(
          services.searchService,
          repositories.collectionQueryRepository,
          services.profileService,
        ),
      getNoteCardsForUrlUseCase: new GetNoteCardsForUrlUseCase(
        repositories.cardQueryRepository,
        services.profileService,
      ),
      getConnectionsForUrlUseCase: new GetConnectionsForUrlUseCase(
        repositories.connectionQueryRepository,
        repositories.cardQueryRepository,
        services.profileService,
      ),
      getAnnotationsForUrlUseCase: new GetAnnotationsForUrlUseCase(
        repositories.cardQueryRepository,
      ),
      getAnnotationUseCase: new GetAnnotationUseCase(
        repositories.cardQueryRepository,
        repositories.collectionQueryRepository,
        services.profileService,
      ),
      getNotesForAnnotationUseCase: new GetNotesForAnnotationUseCase(
        repositories.cardQueryRepository,
        services.profileService,
      ),
      getLibrariesForAnnotationUseCase: new GetLibrariesForAnnotationUseCase(
        repositories.cardQueryRepository,
        services.profileService,
      ),
      getCollectionsForAnnotationUseCase:
        new GetCollectionsForAnnotationUseCase(
          repositories.collectionQueryRepository,
          repositories.cardQueryRepository,
          services.profileService,
          repositories.followsRepository,
        ),
      getConnectionsForAnnotationUseCase:
        new GetConnectionsForAnnotationUseCase(
          repositories.connectionQueryRepository,
          repositories.cardQueryRepository,
          services.profileService,
          services.metadataService,
        ),

      // Connection use cases
      getConnectionsUseCase: new GetConnectionsUseCase(
        repositories.connectionQueryRepository,
        repositories.cardQueryRepository,
        services.identityResolutionService,
        services.metadataService,
        services.profileService,
      ),
      createConnectionUseCase: new CreateConnectionUseCase(
        repositories.connectionRepository,
        repositories.cardRepository,
        services.connectionPublisher,
        services.metadataService,
        services.eventPublisher,
      ),
      updateConnectionUseCase: new UpdateConnectionUseCase(
        repositories.connectionRepository,
        services.connectionPublisher,
        services.eventPublisher,
      ),
      deleteConnectionUseCase: new DeleteConnectionUseCase(
        repositories.connectionRepository,
        services.connectionPublisher,
        services.eventPublisher,
      ),

      // Graph use cases
      getGraphDataUseCase: new GetGraphDataUseCase(
        repositories.graphQueryRepository,
        services.identityResolutionService,
      ),
      getUrlSubGraphUseCase: new GetUrlSubGraphUseCase(
        repositories.graphQueryRepository,
      ),

      // Search use cases
      searchUrlsUseCase,

      // Feed use cases
      getGlobalFeedUseCase: new GetGlobalFeedUseCase(
        repositories.feedRepository,
        services.profileService,
        repositories.cardQueryRepository,
        repositories.collectionRepository,
        repositories.connectionRepository,
        repositories.followsRepository,
      ),
      getGemActivityFeedUseCase: new GetGemActivityFeedUseCase(
        repositories.feedRepository,
        services.profileService,
        repositories.cardQueryRepository,
        repositories.collectionRepository,
        repositories.collectionQueryRepository,
      ),
      getFollowingFeedUseCase: new GetFollowingFeedUseCase(
        repositories.feedRepository,
        services.profileService,
        repositories.cardQueryRepository,
        repositories.collectionRepository,
        repositories.connectionRepository,
        repositories.followsRepository,
      ),
      getBskyFollowingFeedUseCase: new GetBskyFollowingFeedUseCase(
        repositories.feedRepository,
        services.profileService,
        repositories.cardQueryRepository,
        repositories.collectionRepository,
        repositories.connectionRepository,
        repositories.followsRepository,
        services.bskyFollowsService,
        services.identityResolutionService,
      ),
      addActivityToFeedUseCase: new AddActivityToFeedUseCase(
        services.feedService,
        repositories.cardRepository,
        repositories.followsRepository,
        repositories.feedRepository,
      ),
      // Search use cases
      getSimilarCardsForUrlUseCase: new GetSimilarCardsForUrlUseCase(
        services.searchService,
        services.profileService,
      ),
      semanticSearchUrlsUseCase: new SemanticSearchUrlsUseCase(
        services.searchService,
        services.identityResolutionService,
        services.profileService,
      ),
      recommendedCardsUseCase: new RecommendedCardsUseCase(
        services.vectorDatabase,
        repositories.cardQueryRepository,
        services.profileService,
        recommendedCardsRedis,
        undefined,
        globalFeedSeedService,
      ),
      recommendedUsersUseCase: new RecommendedUsersUseCase(
        repositories.cardQueryRepository,
        repositories.followsRepository,
        services.bskyFollowsService,
        services.profileService,
      ),
      recommendedCollectionsUseCase: new RecommendedCollectionsUseCase(
        repositories.collectionQueryRepository,
        repositories.followsRepository,
        services.bskyFollowsService,
        services.profileService,
        undefined,
        globalFeedSeedService,
      ),
      searchBskyPostsForUrlUseCase: new SearchBskyPostsForUrlUseCase(
        services.atProtoAgentService,
      ),
      searchAtProtoAccountsUseCase: new SearchAtProtoAccountsUseCase(
        services.atProtoAgentService,
      ),
      searchLeafletDocsForUrlUseCase: new SearchLeafletDocsForUrlUseCase(
        services.leafletSearchService,
        repositories.cardQueryRepository,
      ),
      pagePartsSearchUseCase,
      // Notification use cases
      getMyNotificationsUseCase: new GetMyNotificationsUseCase(
        repositories.notificationRepository,
        services.profileService,
        repositories.connectionRepository,
        repositories.cardQueryRepository,
      ),
      getUnreadNotificationCountUseCase: new GetUnreadNotificationCountUseCase(
        repositories.notificationRepository,
      ),
      markNotificationsAsReadUseCase: new MarkNotificationsAsReadUseCase(
        repositories.notificationRepository,
      ),
      markAllNotificationsAsReadUseCase: new MarkAllNotificationsAsReadUseCase(
        repositories.notificationRepository,
      ),
    };
  }

  static createForWorker(
    repositories: Repositories,
    services: SharedServices,
  ): WorkerUseCases {
    // ========================================
    // LEVEL 1: Leaf use cases (no use case dependencies)
    // ========================================

    // Feed use cases
    const addActivityToFeedUseCase = new AddActivityToFeedUseCase(
      services.feedService,
      repositories.cardRepository,
      repositories.followsRepository,
      repositories.feedRepository,
    );

    // Search use cases
    const indexUrlForSearchUseCase = new IndexUrlForSearchUseCase(
      services.searchService,
    );
    const indexAnnotationForSearchUseCase = new IndexAnnotationForSearchUseCase(
      services.searchService,
    );
    const deleteAnnotationFromSearchUseCase =
      new DeleteAnnotationFromSearchUseCase(
        services.searchService,
        repositories.cardQueryRepository,
      );

    // Notification use cases
    const createNotificationUseCase = new CreateNotificationUseCase(
      services.notificationService,
    );

    // Card library use cases
    const addUrlToLibraryUseCase = new AddUrlToLibraryUseCase(
      repositories.cardRepository,
      services.metadataService,
      services.cardLibraryService,
      services.cardCollectionService,
      services.eventPublisher,
    );

    const updateUrlCardMetadataUseCase = new UpdateUrlCardMetadataUseCase(
      repositories.cardRepository,
      services.cardPublisher,
      services.eventPublisher,
    );

    const updateConnectionUrlMetadataUseCase =
      new UpdateConnectionUrlMetadataUseCase(repositories.connectionRepository);

    const updateUrlCardAssociationsUseCase =
      new UpdateUrlCardAssociationsUseCase(
        repositories.cardRepository,
        services.cardLibraryService,
        services.cardCollectionService,
        services.eventPublisher,
      );

    const removeCardFromLibraryUseCase = new RemoveCardFromLibraryUseCase(
      repositories.cardRepository,
      services.cardLibraryService,
      services.eventPublisher,
    );

    // Collection use cases
    const createCollectionUseCase = new CreateCollectionUseCase(
      repositories.collectionRepository,
      services.collectionPublisher,
      services.eventPublisher,
    );

    const updateCollectionUseCase = new UpdateCollectionUseCase(
      repositories.collectionRepository,
      services.collectionPublisher,
      services.eventPublisher,
    );

    const deleteCollectionUseCase = new DeleteCollectionUseCase(
      repositories.collectionRepository,
      services.collectionPublisher,
    );

    // Connection use cases
    const createConnectionUseCase = new CreateConnectionUseCase(
      repositories.connectionRepository,
      repositories.cardRepository,
      services.connectionPublisher,
      services.metadataService,
      services.eventPublisher,
    );

    const updateConnectionUseCase = new UpdateConnectionUseCase(
      repositories.connectionRepository,
      services.connectionPublisher,
      services.eventPublisher,
    );

    const deleteConnectionUseCase = new DeleteConnectionUseCase(
      repositories.connectionRepository,
      services.connectionPublisher,
      services.eventPublisher,
    );

    // Follow use cases
    const followTargetUseCase = new FollowTargetUseCase(
      repositories.followsRepository,
      repositories.userRepository,
      repositories.collectionRepository,
      services.followPublisher,
      services.profileService,
      repositories.cardQueryRepository,
      services.eventPublisher,
    );

    const unfollowTargetUseCase = new UnfollowTargetUseCase(
      repositories.followsRepository,
      services.followPublisher,
      services.profileService,
      services.eventPublisher,
    );

    // ========================================
    // LEVEL 2: Process use cases (depend on Level 1)
    // ========================================

    const processCardFirehoseEventUseCase = new ProcessCardFirehoseEventUseCase(
      repositories.atUriResolutionService,
      addUrlToLibraryUseCase,
      updateUrlCardAssociationsUseCase,
      removeCardFromLibraryUseCase,
      repositories.cardRepository,
    );

    const processCollectionFirehoseEventUseCase =
      new ProcessCollectionFirehoseEventUseCase(
        repositories.atUriResolutionService,
        createCollectionUseCase,
        updateCollectionUseCase,
        deleteCollectionUseCase,
      );

    const updateAnnotationAssociationsUseCaseForFirehose =
      new UpdateAnnotationAssociationsUseCase(
        repositories.cardRepository,
        services.cardLibraryService,
        services.cardCollectionService,
        services.eventPublisher,
      );

    const processCollectionLinkFirehoseEventUseCase =
      new ProcessCollectionLinkFirehoseEventUseCase(
        repositories.atUriResolutionService,
        repositories.cardRepository,
        updateUrlCardAssociationsUseCase,
        updateAnnotationAssociationsUseCaseForFirehose,
      );

    const processCollectionLinkRemovalFirehoseEventUseCase =
      new ProcessCollectionLinkRemovalFirehoseEventUseCase(
        repositories.atUriResolutionService,
        repositories.cardRepository,
        updateUrlCardAssociationsUseCase,
        updateAnnotationAssociationsUseCaseForFirehose,
      );

    const processMarginBookmarkFirehoseEventUseCase =
      new ProcessMarginBookmarkFirehoseEventUseCase(
        repositories.atUriResolutionService,
        addUrlToLibraryUseCase,
        removeCardFromLibraryUseCase,
      );

    const processMarginCollectionFirehoseEventUseCase =
      new ProcessMarginCollectionFirehoseEventUseCase(
        repositories.atUriResolutionService,
        createCollectionUseCase,
        updateCollectionUseCase,
        deleteCollectionUseCase,
      );

    const processMarginCollectionItemFirehoseEventUseCase =
      new ProcessMarginCollectionItemFirehoseEventUseCase(
        repositories.atUriResolutionService,
        repositories.cardRepository,
        updateUrlCardAssociationsUseCase,
        updateAnnotationAssociationsUseCaseForFirehose,
      );

    const addAnnotationToLibraryUseCaseForFirehose =
      new AddAnnotationToLibraryUseCase(
        repositories.cardRepository,
        services.cardLibraryService,
        services.cardCollectionService,
        services.eventPublisher,
      );

    const processMarginNoteFirehoseEventUseCase =
      new ProcessMarginNoteFirehoseEventUseCase(
        repositories.atUriResolutionService,
        addUrlToLibraryUseCase,
        addAnnotationToLibraryUseCaseForFirehose,
        updateAnnotationAssociationsUseCaseForFirehose,
        removeCardFromLibraryUseCase,
      );

    const processFollowFirehoseEventUseCase =
      new ProcessFollowFirehoseEventUseCase(
        repositories.atUriResolutionService,
        followTargetUseCase,
        unfollowTargetUseCase,
        repositories.followsRepository,
        repositories.userRepository,
        repositories.collectionRepository,
      );

    const processConnectionFirehoseEventUseCase =
      new ProcessConnectionFirehoseEventUseCase(
        repositories.atUriResolutionService,
        createConnectionUseCase,
        updateConnectionUseCase,
        deleteConnectionUseCase,
      );

    // ========================================
    // LEVEL 3: Sync use cases (depend on Level 2)
    // ========================================

    const syncAccountDataUseCase = new SyncAccountDataUseCase(
      repositories.syncStatusRepository,
      services.atProtoRepoService,
      repositories.atUriResolutionService,
      processMarginBookmarkFirehoseEventUseCase,
      processMarginCollectionFirehoseEventUseCase,
      processMarginCollectionItemFirehoseEventUseCase,
    );

    const syncAnnotationsUseCase = new SyncAnnotationsUseCase(
      repositories.syncStatusRepository,
      services.atProtoRepoService,
      repositories.atUriResolutionService,
      processMarginNoteFirehoseEventUseCase,
      processMarginCollectionItemFirehoseEventUseCase,
    );

    // ========================================
    // Return all use cases
    // ========================================

    return {
      // Level 1
      addActivityToFeedUseCase,
      indexUrlForSearchUseCase,
      indexAnnotationForSearchUseCase,
      deleteAnnotationFromSearchUseCase,
      createNotificationUseCase,
      addUrlToLibraryUseCase,
      updateUrlCardMetadataUseCase,
      updateConnectionUrlMetadataUseCase,
      updateUrlCardAssociationsUseCase,
      removeCardFromLibraryUseCase,
      createCollectionUseCase,
      updateCollectionUseCase,
      deleteCollectionUseCase,
      // Level 2
      processCardFirehoseEventUseCase,
      processCollectionFirehoseEventUseCase,
      processCollectionLinkFirehoseEventUseCase,
      processCollectionLinkRemovalFirehoseEventUseCase,
      processMarginBookmarkFirehoseEventUseCase,
      processMarginCollectionFirehoseEventUseCase,
      processMarginCollectionItemFirehoseEventUseCase,
      processMarginNoteFirehoseEventUseCase,
      processFollowFirehoseEventUseCase,
      processConnectionFirehoseEventUseCase,
      // Level 3
      syncAccountDataUseCase,
      syncAnnotationsUseCase,
    };
  }
}
