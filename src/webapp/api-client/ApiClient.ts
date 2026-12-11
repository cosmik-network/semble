import {
  QueryClient,
  CardClient,
  CollectionClient,
  ConnectionClient,
  UserClient,
  FeedClient,
  NotificationClient,
  TagClient,
  CanvasClient,
} from './clients';
import { createTsRestClient } from './tsRestClient';
import { getApiBaseUrl } from '@/lib/apiBase';
import type {
  // Request types
  AddUrlToLibraryRequest,
  AddAnnotationToLibraryRequest,
  AddCardToLibraryRequest,
  AddCardToCollectionRequest,
  UpdateNoteCardRequest,
  UpdateUrlCardAssociationsRequest,
  UpdateAnnotationCardAssociationsRequest,
  RemoveCardFromLibraryRequest,
  RemoveCardFromCollectionRequest,
  CreateCollectionRequest,
  UpdateCollectionRequest,
  DeleteCollectionRequest,
  LoginWithAppPasswordRequest,
  InitiateOAuthSignInRequest,
  CompleteOAuthSignInRequest,
  RefreshAccessTokenRequest,
  GenerateExtensionTokensRequest,
  GetUrlMetadataParams,
  GetBatchUrlStatsRequest,
  GetMyCardsParams,
  GetCollectionPageParams,
  GetCollectionPageByAtUriParams,
  GetMyCollectionsParams,
  GetGlobalFeedParams,
  GetFollowingFeedParams,
  GetBskyFollowingFeedParams,
  // Response types
  AddUrlToLibraryResponse,
  AddAnnotationToLibraryResponse,
  AddCardToLibraryResponse,
  AddCardToCollectionResponse,
  UpdateNoteCardResponse,
  UpdateUrlCardAssociationsResponse,
  UpdateAnnotationCardAssociationsResponse,
  RemoveCardFromLibraryResponse,
  RemoveCardFromCollectionResponse,
  CreateCollectionResponse,
  UpdateCollectionResponse,
  DeleteCollectionResponse,
  LoginWithAppPasswordResponse,
  InitiateOAuthSignInResponse,
  CompleteOAuthSignInResponse,
  RefreshAccessTokenResponse,
  GenerateExtensionTokensResponse,
  GetUrlMetadataResponse,
  GetBatchUrlStatsResponse,
  GetUrlCardViewResponse,
  GetLibrariesForCardResponse,
  GetCollectionPageResponse,
  GetGlobalFeedResponse,
  GetCollectionsResponse,
  GetCollectionsParams,
  GetCardsParams,
  GetCardsResponse,
  GetProfileResponse,
  GetProfileParams,
  GetUrlStatusForMyLibraryParams,
  GetUrlStatusForMyLibraryResponse,
  GetAnnotationStatusForMyLibraryParams,
  GetAnnotationStatusForMyLibraryResponse,
  GetLibrariesForUrlParams,
  GetLibrariesForUrlResponse,
  GetNoteCardsForUrlParams,
  GetNoteCardsForUrlResponse,
  GetAnnotationsForUrlParams,
  GetAnnotationsForUrlResponse,
  GetNotesForAnnotationParams,
  GetAnnotationResponse,
  GetNotesForAnnotationResponse,
  GetLibrariesForAnnotationParams,
  GetLibrariesForAnnotationResponse,
  GetCollectionsForUrlParams,
  GetCollectionsForUrlResponse,
  GetCollectionsForAnnotationParams,
  GetCollectionsForAnnotationResponse,
  GetRecommendedCollectionsForUrlParams,
  GetRecommendedCollectionsForUrlResponse,
  GetSimilarCardsForUrlParams,
  GetSimilarCardsForUrlResponse,
  SemanticSearchParams,
  SemanticSearchResponse,
  SearchBskyPostsForUrlParams,
  SearchBskyPostsForUrlResponse,
  SearchAtProtoAccountsParams,
  SearchAtProtoAccountsResponse,
  SearchLeafletDocsForUrlParams,
  SearchLeafletDocsForUrlResponse,
  RecommendedUrlsParams,
  RecommendedUrlsResponse,
  RecommendedUsersParams,
  RecommendedUsersResponse,
  RecommendedCollectionsParams,
  RecommendedCollectionsResponse,
  GetMyNotificationsParams,
  GetMyNotificationsResponse,
  GetUnreadNotificationCountResponse,
  MarkNotificationsAsReadRequest,
  MarkNotificationsAsReadResponse,
  MarkAllNotificationsAsReadResponse,
  GetGemActivityFeedParams,
  SearchCollectionsParams,
  GetOpenCollectionsWithContributorParams,
  FollowTargetRequest,
  FollowTargetResponse,
  SubscribeToTargetRequest,
  SubscribeToTargetResponse,
  UpdateSubscriptionRequest,
  UpdateSubscriptionResponse,
  GetMySubscriptionsParams,
  GetMySubscriptionsResponse,
  GetFollowingUsersParams,
  GetFollowingUsersResponse,
  GetBskyFollowedUsersParams,
  GetBskyFollowedUsersResponse,
  FollowManyUsersRequest,
  FollowManyUsersResponse,
  GetFollowersParams,
  GetFollowersResponse,
  GetFollowingCollectionsParams,
  GetFollowingCollectionsResponse,
  GetCollectionFollowersParams,
  GetCollectionFollowersResponse,
  GetFollowingCountParams,
  GetFollowersCountParams,
  GetFollowingCollectionsCountParams,
  GetCollectionFollowersCountParams,
  GetFollowCountResponse,
  GetCollectionContributorsParams,
  GetCollectionContributorsResponse,
  // Connection types
  CreateConnectionRequest,
  CreateConnectionResponse,
  UpdateConnectionRequest,
  UpdateConnectionResponse,
  DeleteConnectionRequest,
  DeleteConnectionResponse,
  GetConnectionsParams,
  GetConnectionsResponse,
  GetConnectionsForUrlParams,
  GetConnectionsForUrlResponse,
  GetConnectionsForAnnotationParams,
  GetConnectionsForAnnotationResponse,
  // Search types
  SearchCardsParams,
  SearchCardsResponse,
  // Tag types
  GetTagsParams,
  GetTagsResponse,
  GetTaggedItemsParams,
  GetTaggedItemsResponse,
  // Graph types
  GetGraphDataParams,
  GetGraphDataResponse,
  GetUrlGraphDataParams,
  // API key types
  ListApiKeysResponse,
  CreateApiKeyRequest,
  CreateApiKeyResponse,
  UpdateApiKeyRequest,
  UpdateApiKeyResponse,
  RevokeApiKeyRequest,
  RevokeApiKeyResponse,
  GetOnboardingStateResponse,
  UpdateOnboardingStateRequest,
  UpdateOnboardingStateResponse,
} from '@semble/types';

// Main API Client class using composition
export class ApiClient {
  private queryClient: QueryClient;
  private cardClient: CardClient;
  private collectionClient: CollectionClient;
  private connectionClient: ConnectionClient;
  private userClient: UserClient;
  private feedClient: FeedClient;
  private notificationClient: NotificationClient;
  private tagClient: TagClient;
  public canvas: CanvasClient;

  constructor(
    private baseUrl: string,
    accessToken?: string,
  ) {
    const client = createTsRestClient(baseUrl, accessToken);
    this.queryClient = new QueryClient(client);
    this.cardClient = new CardClient(client);
    this.collectionClient = new CollectionClient(client);
    this.connectionClient = new ConnectionClient(client);
    this.userClient = new UserClient(client);
    this.feedClient = new FeedClient(client);
    this.notificationClient = new NotificationClient(client);
    this.tagClient = new TagClient(client);
    this.canvas = new CanvasClient(client);
  }

  // Query operations - delegate to QueryClient
  async getUrlMetadata(
    params: GetUrlMetadataParams,
  ): Promise<GetUrlMetadataResponse> {
    return this.queryClient.getUrlMetadata(params);
  }

  async getBatchUrlStats(
    request: GetBatchUrlStatsRequest,
  ): Promise<GetBatchUrlStatsResponse> {
    return this.queryClient.getBatchUrlStats(request);
  }

  async getMyUrlCards(params?: GetMyCardsParams): Promise<GetCardsResponse> {
    return this.queryClient.getMyUrlCards(params);
  }

  async getUrlCards(params: GetCardsParams): Promise<GetCardsResponse> {
    return this.queryClient.getUserUrlCards(params);
  }

  async getUrlCardView(cardId: string): Promise<GetUrlCardViewResponse> {
    return this.queryClient.getUrlCardView(cardId);
  }

  async getLibrariesForCard(
    cardId: string,
  ): Promise<GetLibrariesForCardResponse> {
    return this.queryClient.getLibrariesForCard(cardId);
  }

  async getMyProfile(params?: {
    includeStats?: boolean;
  }): Promise<GetProfileResponse> {
    return this.queryClient.getMyProfile(params);
  }

  async getProfile(params: GetProfileParams): Promise<GetProfileResponse> {
    return this.queryClient.getUserProfile(params);
  }

  async getCollectionPage(
    collectionId: string,
    params?: GetCollectionPageParams,
  ): Promise<GetCollectionPageResponse> {
    return this.queryClient.getCollectionPage(collectionId, params);
  }

  async getCollectionPageByAtUri(
    params: GetCollectionPageByAtUriParams,
  ): Promise<GetCollectionPageResponse> {
    return this.queryClient.getCollectionPageByAtUri(params);
  }

  async getMyCollections(
    params?: GetMyCollectionsParams,
  ): Promise<GetCollectionsResponse> {
    return this.queryClient.getMyCollections(params);
  }

  async getCollections(
    params: GetCollectionsParams,
  ): Promise<GetCollectionsResponse> {
    return this.queryClient.getUserCollections(params);
  }

  async getOpenCollectionsWithContributor(
    params: GetOpenCollectionsWithContributorParams,
  ): Promise<GetCollectionsResponse> {
    return this.queryClient.getOpenCollectionsWithContributor(params);
  }

  async getUrlStatusForMyLibrary(
    params: GetUrlStatusForMyLibraryParams,
  ): Promise<GetUrlStatusForMyLibraryResponse> {
    return this.queryClient.getUrlStatusForMyLibrary(params);
  }

  async getAnnotationStatusForMyLibrary(
    params: GetAnnotationStatusForMyLibraryParams,
  ): Promise<GetAnnotationStatusForMyLibraryResponse> {
    return this.queryClient.getAnnotationStatusForMyLibrary(params);
  }

  async getLibrariesForUrl(
    params: GetLibrariesForUrlParams,
  ): Promise<GetLibrariesForUrlResponse> {
    return this.queryClient.getLibrariesForUrl(params);
  }

  async getNoteCardsForUrl(
    params: GetNoteCardsForUrlParams,
  ): Promise<GetNoteCardsForUrlResponse> {
    return this.queryClient.getNoteCardsForUrl(params);
  }

  async getAnnotationsForUrl(
    params: GetAnnotationsForUrlParams,
  ): Promise<GetAnnotationsForUrlResponse> {
    return this.queryClient.getAnnotationsForUrl(params);
  }

  async getAnnotation(
    params: { cid: string } | { url: string; exact: string },
  ): Promise<GetAnnotationResponse> {
    return this.queryClient.getAnnotation(params);
  }

  async getNotesForAnnotation(
    params: GetNotesForAnnotationParams,
  ): Promise<GetNotesForAnnotationResponse> {
    return this.queryClient.getNotesForAnnotation(params);
  }

  async getLibrariesForAnnotation(
    params: GetLibrariesForAnnotationParams,
  ): Promise<GetLibrariesForAnnotationResponse> {
    return this.queryClient.getLibrariesForAnnotation(params);
  }

  async getCollectionsForUrl(
    params: GetCollectionsForUrlParams,
  ): Promise<GetCollectionsForUrlResponse> {
    return this.queryClient.getCollectionsForUrl(params);
  }

  async getCollectionsForAnnotation(
    params: GetCollectionsForAnnotationParams,
  ): Promise<GetCollectionsForAnnotationResponse> {
    return this.queryClient.getCollectionsForAnnotation(params);
  }

  async getRecommendedCollectionsForUrl(
    params: GetRecommendedCollectionsForUrlParams,
  ): Promise<GetRecommendedCollectionsForUrlResponse> {
    return this.queryClient.getRecommendedCollectionsForUrl(params);
  }

  async getSimilarCardsForUrl(
    params: GetSimilarCardsForUrlParams,
  ): Promise<GetSimilarCardsForUrlResponse> {
    return this.queryClient.getSimilarCardsForUrl(params);
  }

  async semanticSearchUrls(
    params: SemanticSearchParams,
  ): Promise<SemanticSearchResponse> {
    return this.queryClient.semanticSearchUrls(params);
  }

  async searchBskyPosts(
    params: SearchBskyPostsForUrlParams,
  ): Promise<SearchBskyPostsForUrlResponse> {
    return this.queryClient.searchBskyPosts(params);
  }

  async searchAtProtoAccounts(
    params: SearchAtProtoAccountsParams,
  ): Promise<SearchAtProtoAccountsResponse> {
    return this.queryClient.searchAtProtoAccounts(params);
  }

  async searchLeafletDocs(
    params: SearchLeafletDocsForUrlParams,
  ): Promise<SearchLeafletDocsForUrlResponse> {
    return this.queryClient.searchLeafletDocs(params);
  }

  async getRecommendedUrls(
    params: RecommendedUrlsParams,
  ): Promise<RecommendedUrlsResponse> {
    return this.queryClient.getRecommendedUrls(params);
  }

  async getRecommendedUsers(
    params: RecommendedUsersParams,
  ): Promise<RecommendedUsersResponse> {
    return this.queryClient.getRecommendedUsers(params);
  }

  async getRecommendedCollections(
    params: RecommendedCollectionsParams,
  ): Promise<RecommendedCollectionsResponse> {
    return this.queryClient.getRecommendedCollections(params);
  }

  // Follow query operations - delegate to QueryClient
  async getFollowingUsers(
    params: GetFollowingUsersParams,
  ): Promise<GetFollowingUsersResponse> {
    return this.queryClient.getFollowingUsers(params);
  }

  async getFollowers(
    params: GetFollowersParams,
  ): Promise<GetFollowersResponse> {
    return this.queryClient.getFollowers(params);
  }

  async getBskyFollowedUsers(
    params?: GetBskyFollowedUsersParams,
  ): Promise<GetBskyFollowedUsersResponse> {
    return this.queryClient.getBskyFollowedUsers(params);
  }

  async getFollowingCollections(
    params: GetFollowingCollectionsParams,
  ): Promise<GetFollowingCollectionsResponse> {
    return this.queryClient.getFollowingCollections(params);
  }

  async getCollectionFollowers(
    params: GetCollectionFollowersParams,
  ): Promise<GetCollectionFollowersResponse> {
    return this.queryClient.getCollectionFollowers(params);
  }

  async getFollowersCount(
    params: GetFollowersCountParams,
  ): Promise<GetFollowCountResponse> {
    return this.queryClient.getFollowersCount(params);
  }

  async getFollowingCollectionsCount(
    params: GetFollowingCollectionsCountParams,
  ): Promise<GetFollowCountResponse> {
    return this.queryClient.getFollowingCollectionsCount(params);
  }

  async getCollectionFollowersCount(
    params: GetCollectionFollowersCountParams,
  ): Promise<GetFollowCountResponse> {
    return this.queryClient.getCollectionFollowersCount(params);
  }

  async getCollectionContributors(
    params: GetCollectionContributorsParams,
  ): Promise<GetCollectionContributorsResponse> {
    return this.queryClient.getCollectionContributors(params);
  }

  // Card operations - delegate to CardClient
  async addUrlToLibrary(
    request: AddUrlToLibraryRequest,
  ): Promise<AddUrlToLibraryResponse> {
    return this.cardClient.addUrlToLibrary(request);
  }

  async addAnnotationToLibrary(
    request: AddAnnotationToLibraryRequest,
  ): Promise<AddAnnotationToLibraryResponse> {
    return this.cardClient.addAnnotationToLibrary(request);
  }

  async addCardToLibrary(
    request: AddCardToLibraryRequest,
  ): Promise<AddCardToLibraryResponse> {
    return this.cardClient.addCardToLibrary(request);
  }

  async addCardToCollection(
    request: AddCardToCollectionRequest,
  ): Promise<AddCardToCollectionResponse> {
    return this.cardClient.addCardToCollection(request);
  }

  async updateNoteCard(
    request: UpdateNoteCardRequest,
  ): Promise<UpdateNoteCardResponse> {
    return this.cardClient.updateNoteCard(request);
  }

  async updateUrlCardAssociations(
    request: UpdateUrlCardAssociationsRequest,
  ): Promise<UpdateUrlCardAssociationsResponse> {
    return this.cardClient.updateUrlCardAssociations(request);
  }

  async updateAnnotationAssociations(
    request: UpdateAnnotationCardAssociationsRequest,
  ): Promise<UpdateAnnotationCardAssociationsResponse> {
    return this.cardClient.updateAnnotationAssociations(request);
  }

  async removeCardFromLibrary(
    request: RemoveCardFromLibraryRequest,
  ): Promise<RemoveCardFromLibraryResponse> {
    return this.cardClient.removeCardFromLibrary(request);
  }

  async removeCardFromCollection(
    request: RemoveCardFromCollectionRequest,
  ): Promise<RemoveCardFromCollectionResponse> {
    return this.cardClient.removeCardFromCollection(request);
  }

  // Collection operations - delegate to CollectionClient
  async createCollection(
    request: CreateCollectionRequest,
  ): Promise<CreateCollectionResponse> {
    return this.collectionClient.createCollection(request);
  }

  async updateCollection(
    request: UpdateCollectionRequest,
  ): Promise<UpdateCollectionResponse> {
    return this.collectionClient.updateCollection(request);
  }

  async deleteCollection(
    request: DeleteCollectionRequest,
  ): Promise<DeleteCollectionResponse> {
    return this.collectionClient.deleteCollection(request);
  }

  async searchCollections(
    params?: SearchCollectionsParams,
  ): Promise<GetCollectionsResponse> {
    return this.collectionClient.searchCollections(params);
  }

  // User operations - delegate to UserClient
  async loginWithAppPassword(
    request: LoginWithAppPasswordRequest,
  ): Promise<LoginWithAppPasswordResponse> {
    return this.userClient.loginWithAppPassword(request);
  }

  async initiateOAuthSignIn(
    request?: InitiateOAuthSignInRequest,
  ): Promise<InitiateOAuthSignInResponse> {
    return this.userClient.initiateOAuthSignIn(request);
  }

  async completeOAuthSignIn(
    request: CompleteOAuthSignInRequest,
  ): Promise<CompleteOAuthSignInResponse> {
    return this.userClient.completeOAuthSignIn(request);
  }

  async refreshAccessToken(
    request: RefreshAccessTokenRequest,
  ): Promise<RefreshAccessTokenResponse> {
    return this.userClient.refreshAccessToken(request);
  }

  async generateExtensionTokens(
    request?: GenerateExtensionTokensRequest,
  ): Promise<GenerateExtensionTokensResponse> {
    return this.userClient.generateExtensionTokens(request);
  }

  async logout(): Promise<{ success: boolean; message: string }> {
    return this.userClient.logout();
  }

  async followTarget(
    request: FollowTargetRequest,
  ): Promise<FollowTargetResponse> {
    return this.userClient.followTarget(request);
  }

  async followManyUsers(
    request: FollowManyUsersRequest,
  ): Promise<FollowManyUsersResponse> {
    return this.userClient.followManyUsers(request);
  }

  async unfollowTarget(
    targetId: string,
    targetType: 'USER' | 'COLLECTION',
  ): Promise<void> {
    return this.userClient.unfollowTarget(targetId, targetType);
  }

  async subscribeToTarget(
    request: SubscribeToTargetRequest,
  ): Promise<SubscribeToTargetResponse> {
    return this.userClient.subscribeToTarget(request);
  }

  async unsubscribeFromTarget(
    targetId: string,
    targetType: 'USER' | 'COLLECTION',
  ): Promise<void> {
    return this.userClient.unsubscribeFromTarget(targetId, targetType);
  }

  async updateSubscription(
    request: UpdateSubscriptionRequest,
  ): Promise<UpdateSubscriptionResponse> {
    return this.userClient.updateSubscription(request);
  }

  async getMySubscriptions(
    params?: GetMySubscriptionsParams,
  ): Promise<GetMySubscriptionsResponse> {
    return this.queryClient.getMySubscriptions(params);
  }

  // API key operations - delegate to UserClient
  async listApiKeys(): Promise<ListApiKeysResponse> {
    return this.userClient.listApiKeys();
  }

  async createApiKey(
    request: CreateApiKeyRequest,
  ): Promise<CreateApiKeyResponse> {
    return this.userClient.createApiKey(request);
  }

  async updateApiKey(
    request: UpdateApiKeyRequest,
  ): Promise<UpdateApiKeyResponse> {
    return this.userClient.updateApiKey(request);
  }

  async revokeApiKey(
    request: RevokeApiKeyRequest,
  ): Promise<RevokeApiKeyResponse> {
    return this.userClient.revokeApiKey(request);
  }

  async getOnboardingState(): Promise<GetOnboardingStateResponse> {
    return this.userClient.getOnboardingState();
  }

  async updateOnboardingState(
    request: UpdateOnboardingStateRequest,
  ): Promise<UpdateOnboardingStateResponse> {
    return this.userClient.updateOnboardingState(request);
  }

  // Feed operations - delegate to FeedClient
  async getGlobalFeed(
    params?: GetGlobalFeedParams,
  ): Promise<GetGlobalFeedResponse> {
    return this.feedClient.getGlobalFeed(params);
  }

  async getGemsActivityFeed(
    params?: GetGemActivityFeedParams,
  ): Promise<GetGlobalFeedResponse> {
    return this.feedClient.getGemsActivityFeed(params);
  }

  async getFollowingFeed(
    params?: GetFollowingFeedParams,
  ): Promise<GetGlobalFeedResponse> {
    return this.feedClient.getFollowingFeed(params);
  }

  async getBskyFollowingFeed(
    params?: GetBskyFollowingFeedParams,
  ): Promise<GetGlobalFeedResponse> {
    return this.feedClient.getBskyFollowingFeed(params);
  }

  // Notification operations - delegate to NotificationClient
  async getMyNotifications(
    params?: GetMyNotificationsParams,
  ): Promise<GetMyNotificationsResponse> {
    return this.notificationClient.getMyNotifications(params);
  }

  async getUnreadNotificationCount(): Promise<GetUnreadNotificationCountResponse> {
    return this.notificationClient.getUnreadNotificationCount();
  }

  async markNotificationsAsRead(
    request: MarkNotificationsAsReadRequest,
  ): Promise<MarkNotificationsAsReadResponse> {
    return this.notificationClient.markNotificationsAsRead(request);
  }

  async markAllNotificationsAsRead(): Promise<MarkAllNotificationsAsReadResponse> {
    return this.notificationClient.markAllNotificationsAsRead();
  }

  // Connection operations
  async getConnections(
    params: GetConnectionsParams,
  ): Promise<GetConnectionsResponse> {
    return this.queryClient.getConnections(params);
  }

  async createConnection(
    request: CreateConnectionRequest,
  ): Promise<CreateConnectionResponse> {
    return this.connectionClient.createConnection(request);
  }

  async updateConnection(
    request: UpdateConnectionRequest,
  ): Promise<UpdateConnectionResponse> {
    return this.connectionClient.updateConnection(request);
  }

  async deleteConnection(
    request: DeleteConnectionRequest,
  ): Promise<DeleteConnectionResponse> {
    return this.connectionClient.deleteConnection(request);
  }

  async getConnectionsForUrl(
    params: GetConnectionsForUrlParams,
  ): Promise<GetConnectionsForUrlResponse> {
    return this.queryClient.getConnectionsForUrl(params);
  }

  async getConnectionsForAnnotation(
    params: GetConnectionsForAnnotationParams,
  ): Promise<GetConnectionsForAnnotationResponse> {
    return this.queryClient.getConnectionsForAnnotation(params);
  }

  // Search operations
  async searchUrls(params: SearchCardsParams): Promise<SearchCardsResponse> {
    return this.queryClient.searchUrls(params);
  }

  // Tag operations - delegate to TagClient
  async getTags(params?: GetTagsParams): Promise<GetTagsResponse> {
    return this.tagClient.getTags(params);
  }

  async getTaggedItems(
    params: GetTaggedItemsParams,
  ): Promise<GetTaggedItemsResponse> {
    return this.tagClient.getTaggedItems(params);
  }

  // Graph operations
  async getGraphData(
    params?: GetGraphDataParams,
  ): Promise<GetGraphDataResponse> {
    return this.queryClient.getGraphData(params);
  }

  async getUserGraphData(params: {
    identifier: string;
    page?: number;
    limit?: number;
  }): Promise<GetGraphDataResponse> {
    return this.queryClient.getUserGraphData(params);
  }

  async getUrlGraphData(
    params: GetUrlGraphDataParams,
  ): Promise<GetGraphDataResponse> {
    return this.queryClient.getUrlGraphData(params);
  }
}

// Re-export types for convenience
export * from '@semble/types';

// Factory functions for different client types.
// Browser client: NEXT_PUBLIC_API_BASE_URL is '' in remote-API dev mode, which
// intentionally yields a same-origin relative base ('/api') handled by the
// app/api/[...path] proxy. The client DAL is also called from Server
// Components (public endpoints like getUrlMetadata), and server-side fetch
// cannot resolve a relative URL — use the absolute origin there.
export const createApiClient = () => {
  const baseUrl =
    typeof window === 'undefined'
      ? `${getApiBaseUrl()}/api`
      : `${process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:3000'}/api`;
  return new ApiClient(baseUrl);
};

export const createServerApiClient = (accessToken?: string) => {
  return new ApiClient(`${getApiBaseUrl()}/api`, accessToken);
};

// Default client instance for backward compatibility
export const apiClient = createApiClient();
