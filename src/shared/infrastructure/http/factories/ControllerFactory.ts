import { InitiateOAuthSignInController } from '../../../../modules/user/infrastructure/http/controllers/InitiateOAuthSignInController';
import { CompleteOAuthSignInController } from '../../../../modules/user/infrastructure/http/controllers/CompleteOAuthSignInController';
import { RefreshAccessTokenController } from '../../../../modules/user/infrastructure/http/controllers/RefreshAccessTokenController';
import { AddUrlToLibraryController } from '../../../../modules/cards/infrastructure/http/controllers/AddUrlToLibraryController';
import { AddAnnotationToLibraryController } from '../../../../modules/cards/infrastructure/http/controllers/AddAnnotationToLibraryController';
import { AddCardToLibraryController } from '../../../../modules/cards/infrastructure/http/controllers/AddCardToLibraryController';
import { AddCardToCollectionController } from '../../../../modules/cards/infrastructure/http/controllers/AddCardToCollectionController';
import { UpdateNoteCardController } from '../../../../modules/cards/infrastructure/http/controllers/UpdateNoteCardController';
import { UpdateUrlCardAssociationsController } from '../../../../modules/cards/infrastructure/http/controllers/UpdateUrlCardAssociationsController';
import { UpdateAnnotationAssociationsController } from '../../../../modules/cards/infrastructure/http/controllers/UpdateAnnotationAssociationsController';
import { RemoveCardFromLibraryController } from '../../../../modules/cards/infrastructure/http/controllers/RemoveCardFromLibraryController';
import { RemoveCardFromCollectionController } from '../../../../modules/cards/infrastructure/http/controllers/RemoveCardFromCollectionController';
import { GetUrlMetadataController } from '../../../../modules/cards/infrastructure/http/controllers/GetUrlMetadataController';
import { GetBatchUrlStatsController } from '../../../../modules/cards/infrastructure/http/controllers/GetBatchUrlStatsController';
import { GetUrlCardViewController } from '../../../../modules/cards/infrastructure/http/controllers/GetUrlCardViewController';
import { GetLibrariesForCardController } from '../../../../modules/cards/infrastructure/http/controllers/GetLibrariesForCardController';
import { GetMyUrlCardsController } from '../../../../modules/cards/infrastructure/http/controllers/GetMyUrlCardsController';
import { GetUserUrlCardsController } from '../../../../modules/cards/infrastructure/http/controllers/GetUserUrlCardsController';
import { CreateCollectionController } from '../../../../modules/cards/infrastructure/http/controllers/CreateCollectionController';
import { UpdateCollectionController } from '../../../../modules/cards/infrastructure/http/controllers/UpdateCollectionController';
import { DeleteCollectionController } from '../../../../modules/cards/infrastructure/http/controllers/DeleteCollectionController';
import { GetCollectionPageController } from '../../../../modules/cards/infrastructure/http/controllers/GetCollectionPageController';
import { GetMyCollectionsController } from '../../../../modules/cards/infrastructure/http/controllers/GetMyCollectionsController';
import { GetGlobalFeedController } from '../../../../modules/feeds/infrastructure/http/controllers/GetGlobalFeedController';
import { GetGemActivityFeedController } from '../../../../modules/feeds/infrastructure/http/controllers/GetGemActivityFeedController';
import { GetFollowingFeedController } from '../../../../modules/feeds/infrastructure/http/controllers/GetFollowingFeedController';
import { GetBskyFollowingFeedController } from '../../../../modules/feeds/infrastructure/http/controllers/GetBskyFollowingFeedController';
import { GetSimilarCardsForUrlController } from '../../../../modules/search/infrastructure/http/controllers/GetSimilarCardsForUrlController';
import { SemanticSearchUrlsController } from '../../../../modules/search/infrastructure/http/controllers/SemanticSearchUrlsController';
import { RecommendedCardsController } from '../../../../modules/search/infrastructure/http/controllers/RecommendedCardsController';
import { RecommendedUsersController } from '../../../../modules/user/infrastructure/http/controllers/RecommendedUsersController';
import { RecommendedCollectionsController } from '../../../../modules/cards/infrastructure/http/controllers/RecommendedCollectionsController';
import { SearchBskyPostsForUrlController } from '../../../../modules/search/infrastructure/http/controllers/SearchBskyPostsForUrlController';
import { SearchAtProtoAccountsController } from '../../../../modules/search/infrastructure/http/controllers/SearchAtProtoAccountsController';
import { SearchLeafletDocsForUrlController } from '../../../../modules/search/infrastructure/http/controllers/SearchLeafletDocsForUrlController';
import { PagePartsSearchController } from '../../../../modules/search/infrastructure/http/controllers/PagePartsSearchController';
import { UseCases } from './UseCaseFactory';
import { GetMyProfileController } from 'src/modules/cards/infrastructure/http/controllers/GetMyProfileController';
import { GetUserProfileController } from 'src/modules/cards/infrastructure/http/controllers/GetUserProfileController';
import { LoginWithAppPasswordController } from 'src/modules/user/infrastructure/http/controllers/LoginWithAppPasswordController';
import { LogoutController } from 'src/modules/user/infrastructure/http/controllers/LogoutController';
import { GenerateExtensionTokensController } from 'src/modules/user/infrastructure/http/controllers/GenerateExtensionTokensController';
import { ListApiKeysController } from '../../../../modules/user/infrastructure/http/controllers/ListApiKeysController';
import { CreateApiKeyController } from '../../../../modules/user/infrastructure/http/controllers/CreateApiKeyController';
import { UpdateApiKeyController } from '../../../../modules/user/infrastructure/http/controllers/UpdateApiKeyController';
import { RevokeApiKeyController } from '../../../../modules/user/infrastructure/http/controllers/RevokeApiKeyController';
import { GetOnboardingStateController } from '../../../../modules/user/infrastructure/http/controllers/GetOnboardingStateController';
import { UpdateOnboardingStateController } from '../../../../modules/user/infrastructure/http/controllers/UpdateOnboardingStateController';
import { GetUserCollectionsController } from 'src/modules/cards/infrastructure/http/controllers/GetUserCollectionsController';
import { SearchCollectionsController } from 'src/modules/cards/infrastructure/http/controllers/SearchCollectionsController';
import { GetTagsController } from 'src/modules/cards/infrastructure/http/controllers/GetTagsController';
import { GetTaggedItemsController } from 'src/modules/cards/infrastructure/http/controllers/GetTaggedItemsController';
import { GetOpenCollectionsWithContributorController } from 'src/modules/cards/infrastructure/http/controllers/GetOpenCollectionsWithContributorController';
import { GetCollectionPageByAtUriController } from 'src/modules/cards/infrastructure/http/controllers/GetCollectionPageByAtUriController';
import { GetUrlStatusForMyLibraryController } from '../../../../modules/cards/infrastructure/http/controllers/GetUrlStatusForMyLibraryController';
import { GetAnnotationStatusForMyLibraryController } from '../../../../modules/cards/infrastructure/http/controllers/GetAnnotationStatusForMyLibraryController';
import { GetLibrariesForUrlController } from '../../../../modules/cards/infrastructure/http/controllers/GetLibrariesForUrlController';
import { GetRecommendedCollectionsForUrlController } from '../../../../modules/cards/infrastructure/http/controllers/GetRecommendedCollectionsForUrlController';
import { GetCollectionsForUrlController } from '../../../../modules/cards/infrastructure/http/controllers/GetCollectionsForUrlController';
import { GetNoteCardsForUrlController } from '../../../../modules/cards/infrastructure/http/controllers/GetNoteCardsForUrlController';
import { GetAnnotationController } from '../../../../modules/cards/infrastructure/http/controllers/GetAnnotationController';
import { GetAnnotationsForUrlController } from '../../../../modules/cards/infrastructure/http/controllers/GetAnnotationsForUrlController';
import { GetNotesForAnnotationController } from '../../../../modules/cards/infrastructure/http/controllers/GetNotesForAnnotationController';
import { GetLibrariesForAnnotationController } from '../../../../modules/cards/infrastructure/http/controllers/GetLibrariesForAnnotationController';
import { GetCollectionsForAnnotationController } from '../../../../modules/cards/infrastructure/http/controllers/GetCollectionsForAnnotationController';
import { GetMyNotificationsController } from '../../../../modules/notifications/infrastructure/http/controllers/GetMyNotificationsController';
import { GetUnreadNotificationCountController } from '../../../../modules/notifications/infrastructure/http/controllers/GetUnreadNotificationCountController';
import { MarkNotificationsAsReadController } from '../../../../modules/notifications/infrastructure/http/controllers/MarkNotificationsAsReadController';
import { MarkAllNotificationsAsReadController } from '../../../../modules/notifications/infrastructure/http/controllers/MarkAllNotificationsAsReadController';
import { CanvasController } from '../../../../modules/canvas/infrastructure/http/controllers/CanvasController';
import { FollowTargetController } from '../../../../modules/user/infrastructure/http/controllers/FollowTargetController';
import { FollowManyUsersController } from '../../../../modules/user/infrastructure/http/controllers/FollowManyUsersController';
import { GetBskyFollowedSembleUsersController } from '../../../../modules/user/infrastructure/http/controllers/GetBskyFollowedSembleUsersController';
import { UnfollowTargetController } from '../../../../modules/user/infrastructure/http/controllers/UnfollowTargetController';
import { SubscribeToTargetController } from '../../../../modules/user/infrastructure/http/controllers/SubscribeToTargetController';
import { UnsubscribeFromTargetController } from '../../../../modules/user/infrastructure/http/controllers/UnsubscribeFromTargetController';
import { UpdateSubscriptionController } from '../../../../modules/user/infrastructure/http/controllers/UpdateSubscriptionController';
import { GetMySubscriptionsController } from '../../../../modules/user/infrastructure/http/controllers/GetMySubscriptionsController';
import { GetFollowingUsersController } from '../../../../modules/user/infrastructure/http/controllers/GetFollowingUsersController';
import { GetFollowersController } from '../../../../modules/user/infrastructure/http/controllers/GetFollowersController';
import { GetFollowingCollectionsController } from '../../../../modules/user/infrastructure/http/controllers/GetFollowingCollectionsController';
import { GetFollowingCountController } from '../../../../modules/user/infrastructure/http/controllers/GetFollowingCountController';
import { GetFollowersCountController } from '../../../../modules/user/infrastructure/http/controllers/GetFollowersCountController';
import { GetFollowingCollectionsCountController } from '../../../../modules/user/infrastructure/http/controllers/GetFollowingCollectionsCountController';
import { GetUserStatsController } from '../../../../modules/user/infrastructure/http/controllers/GetUserStatsController';
import { GetCollectionFollowersController } from '../../../../modules/cards/infrastructure/http/controllers/GetCollectionFollowersController';
import { GetCollectionFollowersCountController } from '../../../../modules/cards/infrastructure/http/controllers/GetCollectionFollowersCountController';
import { GetCollectionContributorsController } from '../../../../modules/cards/infrastructure/http/controllers/GetCollectionContributorsController';
import { CreateConnectionController } from '../../../../modules/cards/infrastructure/http/controllers/CreateConnectionController';
import { UpdateConnectionController } from '../../../../modules/cards/infrastructure/http/controllers/UpdateConnectionController';
import { DeleteConnectionController } from '../../../../modules/cards/infrastructure/http/controllers/DeleteConnectionController';
import { GetConnectionsController } from '../../../../modules/cards/infrastructure/http/controllers/GetConnectionsController';
import { GetConnectionsForUrlController } from '../../../../modules/cards/infrastructure/http/controllers/GetConnectionsForUrlController';
import { GetConnectionsForAnnotationController } from '../../../../modules/cards/infrastructure/http/controllers/GetConnectionsForAnnotationController';
import { SearchUrlsController } from '../../../../modules/cards/infrastructure/http/controllers/SearchUrlsController';
import { GetGraphDataController } from '../../../../modules/cards/infrastructure/http/controllers/GetGraphDataController';
import { GetUserGraphDataController } from '../../../../modules/cards/infrastructure/http/controllers/GetUserGraphDataController';
import { GetUrlGraphDataController } from '../../../../modules/cards/infrastructure/http/controllers/GetUrlGraphDataController';
import { CookieService } from '../services/CookieService';
import { Services } from './ServiceFactory';
import { Repositories } from './RepositoryFactory';

export interface Controllers {
  // User controllers
  loginWithAppPasswordController: LoginWithAppPasswordController;
  logoutController: LogoutController;
  initiateOAuthSignInController: InitiateOAuthSignInController;
  completeOAuthSignInController: CompleteOAuthSignInController;
  getMyProfileController: GetMyProfileController;
  getUserProfileController: GetUserProfileController;
  refreshAccessTokenController: RefreshAccessTokenController;
  generateExtensionTokensController: GenerateExtensionTokensController;
  listApiKeysController: ListApiKeysController;
  createApiKeyController: CreateApiKeyController;
  updateApiKeyController: UpdateApiKeyController;
  revokeApiKeyController: RevokeApiKeyController;
  getOnboardingStateController: GetOnboardingStateController;
  updateOnboardingStateController: UpdateOnboardingStateController;
  followTargetController: FollowTargetController;
  followManyUsersController: FollowManyUsersController;
  unfollowTargetController: UnfollowTargetController;
  getBskyFollowedSembleUsersController: GetBskyFollowedSembleUsersController;
  subscribeToTargetController: SubscribeToTargetController;
  unsubscribeFromTargetController: UnsubscribeFromTargetController;
  updateSubscriptionController: UpdateSubscriptionController;
  getMySubscriptionsController: GetMySubscriptionsController;
  getFollowingUsersController: GetFollowingUsersController;
  getFollowersController: GetFollowersController;
  getFollowingCollectionsController: GetFollowingCollectionsController;
  getFollowingCountController: GetFollowingCountController;
  getFollowersCountController: GetFollowersCountController;
  getFollowingCollectionsCountController: GetFollowingCollectionsCountController;
  getUserStatsController: GetUserStatsController;
  // Card controllers
  addUrlToLibraryController: AddUrlToLibraryController;
  addAnnotationToLibraryController: AddAnnotationToLibraryController;
  addCardToLibraryController: AddCardToLibraryController;
  addCardToCollectionController: AddCardToCollectionController;
  updateNoteCardController: UpdateNoteCardController;
  updateUrlCardAssociationsController: UpdateUrlCardAssociationsController;
  updateAnnotationAssociationsController: UpdateAnnotationAssociationsController;
  removeCardFromLibraryController: RemoveCardFromLibraryController;
  removeCardFromCollectionController: RemoveCardFromCollectionController;
  getUrlMetadataController: GetUrlMetadataController;
  getBatchUrlStatsController: GetBatchUrlStatsController;
  getUrlCardViewController: GetUrlCardViewController;
  getLibrariesForCardController: GetLibrariesForCardController;
  getMyUrlCardsController: GetMyUrlCardsController;
  getUserUrlCardsController: GetUserUrlCardsController;
  createCollectionController: CreateCollectionController;
  updateCollectionController: UpdateCollectionController;
  deleteCollectionController: DeleteCollectionController;
  getCollectionPageController: GetCollectionPageController;
  getCollectionPageByAtUriController: GetCollectionPageByAtUriController;
  getMyCollectionsController: GetMyCollectionsController;
  getCollectionsController: GetUserCollectionsController;
  searchCollectionsController: SearchCollectionsController;
  getTagsController: GetTagsController;
  getTaggedItemsController: GetTaggedItemsController;
  getOpenCollectionsWithContributorController: GetOpenCollectionsWithContributorController;
  getUrlStatusForMyLibraryController: GetUrlStatusForMyLibraryController;
  getAnnotationStatusForMyLibraryController: GetAnnotationStatusForMyLibraryController;
  getLibrariesForUrlController: GetLibrariesForUrlController;
  getCollectionsForUrlController: GetCollectionsForUrlController;
  getRecommendedCollectionsForUrlController: GetRecommendedCollectionsForUrlController;
  getNoteCardsForUrlController: GetNoteCardsForUrlController;
  getAnnotationsForUrlController: GetAnnotationsForUrlController;
  getAnnotationController: GetAnnotationController;
  getNotesForAnnotationController: GetNotesForAnnotationController;
  getLibrariesForAnnotationController: GetLibrariesForAnnotationController;
  getCollectionsForAnnotationController: GetCollectionsForAnnotationController;
  getCollectionFollowersController: GetCollectionFollowersController;
  getCollectionFollowersCountController: GetCollectionFollowersCountController;
  getCollectionContributorsController: GetCollectionContributorsController;
  // Connection controllers
  getConnectionsController: GetConnectionsController;
  createConnectionController: CreateConnectionController;
  updateConnectionController: UpdateConnectionController;
  deleteConnectionController: DeleteConnectionController;
  getConnectionsForUrlController: GetConnectionsForUrlController;
  getConnectionsForAnnotationController: GetConnectionsForAnnotationController;
  // Graph controllers
  getGraphDataController: GetGraphDataController;
  getUserGraphDataController: GetUserGraphDataController;
  getUrlGraphDataController: GetUrlGraphDataController;
  // Search controllers
  searchUrlsController: SearchUrlsController;
  // Feed controllers
  getGlobalFeedController: GetGlobalFeedController;
  getGemActivityFeedController: GetGemActivityFeedController;
  getFollowingFeedController: GetFollowingFeedController;
  getBskyFollowingFeedController: GetBskyFollowingFeedController;
  // Search controllers
  getSimilarCardsForUrlController: GetSimilarCardsForUrlController;
  semanticSearchUrlsController: SemanticSearchUrlsController;
  recommendedCardsController: RecommendedCardsController;
  recommendedUsersController: RecommendedUsersController;
  recommendedCollectionsController: RecommendedCollectionsController;
  searchBskyPostsForUrlController: SearchBskyPostsForUrlController;
  searchAtProtoAccountsController: SearchAtProtoAccountsController;
  searchLeafletDocsForUrlController: SearchLeafletDocsForUrlController;
  pagePartsSearchController: PagePartsSearchController;
  // Notification controllers
  getMyNotificationsController: GetMyNotificationsController;
  getUnreadNotificationCountController: GetUnreadNotificationCountController;
  markNotificationsAsReadController: MarkNotificationsAsReadController;
  markAllNotificationsAsReadController: MarkAllNotificationsAsReadController;
  // Canvas controllers
  canvasController: CanvasController;
}

export class ControllerFactory {
  static create(
    useCases: UseCases,
    cookieService: CookieService,
    services: Services,
    repositories: Repositories,
    appUrl: string,
    serviceDid: string,
  ): Controllers {
    return {
      // User controllers
      loginWithAppPasswordController: new LoginWithAppPasswordController(
        useCases.loginWithAppPasswordUseCase,
        cookieService,
      ),
      logoutController: new LogoutController(
        useCases.logoutUseCase,
        cookieService,
      ),
      initiateOAuthSignInController: new InitiateOAuthSignInController(
        useCases.initiateOAuthSignInUseCase,
      ),
      completeOAuthSignInController: new CompleteOAuthSignInController(
        useCases.completeOAuthSignInUseCase,
        cookieService,
      ),
      getMyProfileController: new GetMyProfileController(
        useCases.getProfileUseCase,
        // Cheap existence check of the stored ATProto OAuth session (never a
        // restore — that could trigger a token refresh on every auth poll).
        // Mock auth has no real session store, so report valid; on store
        // errors, also report valid rather than logging users out over a
        // transient DB failure.
        async (did: string) => {
          if (services.configService.shouldUseMockAuth()) {
            return true;
          }
          try {
            const session = await repositories.oauthSessionStore.get(did);
            return session !== undefined;
          } catch (error) {
            console.warn(
              `[ControllerFactory] Failed to check ATProto session for ${did}, assuming valid`,
              error,
            );
            return true;
          }
        },
      ),
      getUserProfileController: new GetUserProfileController(
        useCases.getProfileUseCase,
      ),
      refreshAccessTokenController: new RefreshAccessTokenController(
        useCases.refreshAccessTokenUseCase,
        cookieService,
      ),
      generateExtensionTokensController: new GenerateExtensionTokensController(
        useCases.generateExtensionTokensUseCase,
      ),
      listApiKeysController: new ListApiKeysController(
        useCases.listApiKeysUseCase,
      ),
      createApiKeyController: new CreateApiKeyController(
        useCases.createApiKeyUseCase,
      ),
      updateApiKeyController: new UpdateApiKeyController(
        useCases.updateApiKeyUseCase,
      ),
      revokeApiKeyController: new RevokeApiKeyController(
        useCases.revokeApiKeyUseCase,
      ),
      getOnboardingStateController: new GetOnboardingStateController(
        useCases.getOnboardingStateUseCase,
      ),
      updateOnboardingStateController: new UpdateOnboardingStateController(
        useCases.updateOnboardingStateUseCase,
      ),
      followTargetController: new FollowTargetController(
        useCases.followTargetUseCase,
      ),
      followManyUsersController: new FollowManyUsersController(
        useCases.followManyUsersUseCase,
      ),
      unfollowTargetController: new UnfollowTargetController(
        useCases.unfollowTargetUseCase,
      ),
      getBskyFollowedSembleUsersController:
        new GetBskyFollowedSembleUsersController(
          useCases.getBskyFollowedSembleUsersUseCase,
        ),
      subscribeToTargetController: new SubscribeToTargetController(
        useCases.subscribeToTargetUseCase,
      ),
      unsubscribeFromTargetController: new UnsubscribeFromTargetController(
        useCases.unsubscribeFromTargetUseCase,
      ),
      updateSubscriptionController: new UpdateSubscriptionController(
        useCases.updateSubscriptionUseCase,
      ),
      getMySubscriptionsController: new GetMySubscriptionsController(
        useCases.getMySubscriptionsUseCase,
      ),
      getFollowingUsersController: new GetFollowingUsersController(
        useCases.getFollowingUsersUseCase,
      ),
      getFollowersController: new GetFollowersController(
        useCases.getFollowersUseCase,
      ),
      getFollowingCollectionsController: new GetFollowingCollectionsController(
        useCases.getFollowingCollectionsUseCase,
      ),
      getFollowingCountController: new GetFollowingCountController(
        useCases.getFollowingCountUseCase,
      ),
      getFollowersCountController: new GetFollowersCountController(
        useCases.getFollowersCountUseCase,
      ),
      getFollowingCollectionsCountController:
        new GetFollowingCollectionsCountController(
          useCases.getFollowingCollectionsCountUseCase,
        ),
      getUserStatsController: new GetUserStatsController(
        useCases.getUserStatsUseCase,
      ),

      // Card controllers
      addUrlToLibraryController: new AddUrlToLibraryController(
        useCases.addUrlToLibraryUseCase,
      ),
      addAnnotationToLibraryController: new AddAnnotationToLibraryController(
        useCases.addAnnotationToLibraryUseCase,
      ),
      addCardToLibraryController: new AddCardToLibraryController(
        useCases.addCardToLibraryUseCase,
      ),
      addCardToCollectionController: new AddCardToCollectionController(
        useCases.addCardToCollectionUseCase,
      ),
      updateNoteCardController: new UpdateNoteCardController(
        useCases.updateNoteCardUseCase,
      ),
      updateUrlCardAssociationsController:
        new UpdateUrlCardAssociationsController(
          useCases.updateUrlCardAssociationsUseCase,
        ),
      updateAnnotationAssociationsController:
        new UpdateAnnotationAssociationsController(
          useCases.updateAnnotationAssociationsUseCase,
        ),
      removeCardFromLibraryController: new RemoveCardFromLibraryController(
        useCases.removeCardFromLibraryUseCase,
      ),
      removeCardFromCollectionController:
        new RemoveCardFromCollectionController(
          useCases.removeCardFromCollectionUseCase,
        ),
      getUrlMetadataController: new GetUrlMetadataController(
        useCases.getUrlMetadataUseCase,
      ),
      getBatchUrlStatsController: new GetBatchUrlStatsController(
        useCases.getBatchUrlStatsUseCase,
      ),
      getUrlCardViewController: new GetUrlCardViewController(
        useCases.getUrlCardViewUseCase,
      ),
      getLibrariesForCardController: new GetLibrariesForCardController(
        useCases.getLibrariesForCardUseCase,
      ),
      getMyUrlCardsController: new GetMyUrlCardsController(
        useCases.getMyUrlCardsUseCase,
      ),
      getUserUrlCardsController: new GetUserUrlCardsController(
        useCases.getMyUrlCardsUseCase,
      ),
      createCollectionController: new CreateCollectionController(
        useCases.createCollectionUseCase,
      ),
      updateCollectionController: new UpdateCollectionController(
        useCases.updateCollectionUseCase,
      ),
      deleteCollectionController: new DeleteCollectionController(
        useCases.deleteCollectionUseCase,
      ),
      getCollectionPageController: new GetCollectionPageController(
        useCases.getCollectionPageUseCase,
      ),
      getCollectionPageByAtUriController:
        new GetCollectionPageByAtUriController(
          useCases.getCollectionPageByAtUriUseCase,
        ),
      getMyCollectionsController: new GetMyCollectionsController(
        useCases.getCollectionsUseCase,
      ),
      getCollectionsController: new GetUserCollectionsController(
        useCases.getCollectionsUseCase,
      ),
      searchCollectionsController: new SearchCollectionsController(
        useCases.searchCollectionsUseCase,
      ),
      getTagsController: new GetTagsController(useCases.getTagsUseCase),
      getTaggedItemsController: new GetTaggedItemsController(
        useCases.getTaggedItemsUseCase,
      ),
      getOpenCollectionsWithContributorController:
        new GetOpenCollectionsWithContributorController(
          useCases.getOpenCollectionsWithContributorUseCase,
        ),
      getUrlStatusForMyLibraryController:
        new GetUrlStatusForMyLibraryController(
          useCases.getUrlStatusForMyLibraryUseCase,
        ),
      getAnnotationStatusForMyLibraryController:
        new GetAnnotationStatusForMyLibraryController(
          useCases.getAnnotationStatusForMyLibraryUseCase,
        ),
      getLibrariesForUrlController: new GetLibrariesForUrlController(
        useCases.getLibrariesForUrlUseCase,
      ),
      getCollectionsForUrlController: new GetCollectionsForUrlController(
        useCases.getCollectionsForUrlUseCase,
      ),
      getRecommendedCollectionsForUrlController:
        new GetRecommendedCollectionsForUrlController(
          useCases.getRecommendedCollectionsForUrlUseCase,
        ),
      getNoteCardsForUrlController: new GetNoteCardsForUrlController(
        useCases.getNoteCardsForUrlUseCase,
      ),
      getAnnotationsForUrlController: new GetAnnotationsForUrlController(
        useCases.getAnnotationsForUrlUseCase,
      ),
      getAnnotationController: new GetAnnotationController(
        useCases.getAnnotationUseCase,
      ),
      getNotesForAnnotationController: new GetNotesForAnnotationController(
        useCases.getNotesForAnnotationUseCase,
      ),
      getLibrariesForAnnotationController:
        new GetLibrariesForAnnotationController(
          useCases.getLibrariesForAnnotationUseCase,
        ),
      getCollectionsForAnnotationController:
        new GetCollectionsForAnnotationController(
          useCases.getCollectionsForAnnotationUseCase,
        ),
      getCollectionFollowersController: new GetCollectionFollowersController(
        useCases.getCollectionFollowersUseCase,
      ),
      getCollectionFollowersCountController:
        new GetCollectionFollowersCountController(
          useCases.getCollectionFollowersCountUseCase,
        ),
      getCollectionContributorsController:
        new GetCollectionContributorsController(
          useCases.getCollectionContributorsUseCase,
        ),

      // Connection controllers
      getConnectionsController: new GetConnectionsController(
        useCases.getConnectionsUseCase,
      ),
      createConnectionController: new CreateConnectionController(
        useCases.createConnectionUseCase,
      ),
      updateConnectionController: new UpdateConnectionController(
        useCases.updateConnectionUseCase,
      ),
      deleteConnectionController: new DeleteConnectionController(
        useCases.deleteConnectionUseCase,
      ),
      getConnectionsForUrlController: new GetConnectionsForUrlController(
        useCases.getConnectionsForUrlUseCase,
      ),
      getConnectionsForAnnotationController:
        new GetConnectionsForAnnotationController(
          useCases.getConnectionsForAnnotationUseCase,
        ),

      // Graph controllers
      getGraphDataController: new GetGraphDataController(
        useCases.getGraphDataUseCase,
      ),
      getUserGraphDataController: new GetUserGraphDataController(
        useCases.getGraphDataUseCase,
      ),
      getUrlGraphDataController: new GetUrlGraphDataController(
        useCases.getUrlSubGraphUseCase,
      ),

      // Search controllers
      searchUrlsController: new SearchUrlsController(
        useCases.searchUrlsUseCase,
      ),

      // Feed controllers
      getGlobalFeedController: new GetGlobalFeedController(
        useCases.getGlobalFeedUseCase,
      ),
      getGemActivityFeedController: new GetGemActivityFeedController(
        useCases.getGemActivityFeedUseCase,
      ),
      getFollowingFeedController: new GetFollowingFeedController(
        useCases.getFollowingFeedUseCase,
      ),
      getBskyFollowingFeedController: new GetBskyFollowingFeedController(
        useCases.getBskyFollowingFeedUseCase,
      ),
      // Search controllers
      getSimilarCardsForUrlController: new GetSimilarCardsForUrlController(
        useCases.getSimilarCardsForUrlUseCase,
      ),
      semanticSearchUrlsController: new SemanticSearchUrlsController(
        useCases.semanticSearchUrlsUseCase,
      ),
      recommendedCardsController: new RecommendedCardsController(
        useCases.recommendedCardsUseCase,
      ),
      recommendedUsersController: new RecommendedUsersController(
        useCases.recommendedUsersUseCase,
      ),
      recommendedCollectionsController: new RecommendedCollectionsController(
        useCases.recommendedCollectionsUseCase,
      ),
      searchBskyPostsForUrlController: new SearchBskyPostsForUrlController(
        useCases.searchBskyPostsForUrlUseCase,
      ),
      searchAtProtoAccountsController: new SearchAtProtoAccountsController(
        useCases.searchAtProtoAccountsUseCase,
      ),
      searchLeafletDocsForUrlController: new SearchLeafletDocsForUrlController(
        useCases.searchLeafletDocsForUrlUseCase,
      ),
      pagePartsSearchController: new PagePartsSearchController(
        useCases.pagePartsSearchUseCase,
        appUrl,
        serviceDid,
        services.identityResolutionService,
      ),
      // Notification controllers
      getMyNotificationsController: new GetMyNotificationsController(
        useCases.getMyNotificationsUseCase,
      ),
      getUnreadNotificationCountController:
        new GetUnreadNotificationCountController(
          useCases.getUnreadNotificationCountUseCase,
        ),
      markNotificationsAsReadController: new MarkNotificationsAsReadController(
        useCases.markNotificationsAsReadUseCase,
      ),
      markAllNotificationsAsReadController:
        new MarkAllNotificationsAsReadController(
          useCases.markAllNotificationsAsReadUseCase,
        ),
      canvasController: new CanvasController(services.canvasService),
    };
  }
}
