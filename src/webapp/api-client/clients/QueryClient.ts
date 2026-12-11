import { BaseClient } from './BaseClient';
import { unwrap } from '../unwrap';
import {
  GetUrlMetadataResponse,
  GetCardsResponse,
  GetUrlCardViewResponse,
  GetLibrariesForCardResponse,
  GetProfileResponse,
  GetCollectionPageResponse,
  GetCollectionsResponse,
  GetUrlStatusForMyLibraryResponse,
  GetUrlMetadataParams,
  GetBatchUrlStatsRequest,
  GetBatchUrlStatsResponse,
  GetMyCardsParams,
  GetCardsParams,
  GetCollectionPageParams,
  GetMyCollectionsParams,
  GetCollectionsParams,
  GetCollectionPageByAtUriParams,
  GetProfileParams,
  GetUrlStatusForMyLibraryParams,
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
  GetOpenCollectionsWithContributorParams,
  GetFollowingUsersParams,
  GetFollowingUsersResponse,
  GetBskyFollowedUsersParams,
  GetBskyFollowedUsersResponse,
  GetFollowersParams,
  GetFollowersResponse,
  GetFollowingCollectionsParams,
  GetFollowingCollectionsResponse,
  GetCollectionFollowersParams,
  GetCollectionFollowersResponse,
  GetFollowersCountParams,
  GetFollowingCollectionsCountParams,
  GetCollectionFollowersCountParams,
  GetFollowCountResponse,
  GetCollectionContributorsParams,
  GetCollectionContributorsResponse,
  GetConnectionsParams,
  GetConnectionsResponse,
  SearchCardsParams,
  SearchCardsResponse,
  GetGraphDataParams,
  GetGraphDataResponse,
  GetConnectionsForUrlParams,
  GetConnectionsForAnnotationParams,
  GetConnectionsForAnnotationResponse,
  GetConnectionsForUrlResponse,
  GetUrlGraphDataParams,
  GetMySubscriptionsParams,
  GetMySubscriptionsResponse,
  RecommendedUrlsParams,
  RecommendedUrlsResponse,
  RecommendedUsersParams,
  RecommendedUsersResponse,
  RecommendedCollectionsParams,
  RecommendedCollectionsResponse,
} from '@semble/types';

export class QueryClient extends BaseClient {
  async getUrlMetadata(
    params: GetUrlMetadataParams,
  ): Promise<GetUrlMetadataResponse> {
    const res = await this.client.cards.urlMetadata({
      query: { url: params.url, includeStats: params.includeStats },
    });
    return unwrap<GetUrlMetadataResponse>(res);
  }

  async getBatchUrlStats(
    request: GetBatchUrlStatsRequest,
  ): Promise<GetBatchUrlStatsResponse> {
    const res = await this.client.cards.batchUrlStats({ body: request });
    return unwrap<GetBatchUrlStatsResponse>(res);
  }

  async getMyUrlCards(params?: GetMyCardsParams): Promise<GetCardsResponse> {
    const res = await this.client.cards.myCards({
      query: {
        page: params?.page,
        limit: params?.limit,
        sortBy: params?.sortBy,
        sortOrder: params?.sortOrder,
        urlType: params?.urlType,
        uncollected: params?.uncollected ? true : undefined,
        searchText: params?.searchText,
        cardTypes: params?.cardTypes,
      },
    });
    return unwrap<GetCardsResponse>(res);
  }

  async getUserUrlCards(params: GetCardsParams): Promise<GetCardsResponse> {
    const res = await this.client.cards.cardsByUser({
      query: {
        identifier: params.identifier,
        page: params.page,
        limit: params.limit,
        sortBy: params.sortBy,
        sortOrder: params.sortOrder,
        urlType: params.urlType,
        uncollected: params.uncollected ? true : undefined,
        searchText: params.searchText,
        cardTypes: params.cardTypes,
      },
    });
    return unwrap<GetCardsResponse>(res);
  }

  async getUrlCardView(cardId: string): Promise<GetUrlCardViewResponse> {
    const res = await this.client.cards.cardById({ query: { cardId } });
    return unwrap<GetUrlCardViewResponse>(res);
  }

  async getLibrariesForCard(
    cardId: string,
  ): Promise<GetLibrariesForCardResponse> {
    const res = await this.client.cards.cardLibraries({ query: { cardId } });
    return unwrap<GetLibrariesForCardResponse>(res);
  }

  async getMyProfile(params?: {
    includeStats?: boolean;
  }): Promise<GetProfileResponse> {
    const res = await this.client.users.myProfile({
      query: { includeStats: params?.includeStats },
    });
    return unwrap<GetProfileResponse>(res);
  }

  async getUserProfile(params: GetProfileParams): Promise<GetProfileResponse> {
    const res = await this.client.users.userProfile({
      query: {
        identifier: params.identifier,
        includeStats: params.includeStats,
      },
    });
    return unwrap<GetProfileResponse>(res);
  }

  async getCollectionPage(
    collectionId: string,
    params?: GetCollectionPageParams,
  ): Promise<GetCollectionPageResponse> {
    const res = await this.client.collections.collectionById({
      query: {
        collectionId,
        page: params?.page,
        limit: params?.limit,
        sortBy: params?.sortBy,
        sortOrder: params?.sortOrder,
        urlType: params?.urlType,
        cardTypes: params?.cardTypes,
      },
    });
    return unwrap<GetCollectionPageResponse>(res);
  }

  async getCollectionPageByAtUri(
    params: GetCollectionPageByAtUriParams,
  ): Promise<GetCollectionPageResponse> {
    const { handle, recordKey, page, limit, sortBy, sortOrder, urlType } =
      params;
    const res = await this.client.collections.collectionByAtUri({
      query: {
        handle,
        recordKey,
        page,
        limit,
        sortBy,
        sortOrder,
        urlType,
        cardTypes: params.cardTypes,
      },
    });
    return unwrap<GetCollectionPageResponse>(res);
  }

  async getMyCollections(
    params?: GetMyCollectionsParams,
  ): Promise<GetCollectionsResponse> {
    const res = await this.client.collections.myCollections({
      query: {
        page: params?.page,
        limit: params?.limit,
        sortBy: params?.sortBy,
        sortOrder: params?.sortOrder,
        searchText: params?.searchText,
      },
    });
    return unwrap<GetCollectionsResponse>(res);
  }

  async getUserCollections(
    params: GetCollectionsParams,
  ): Promise<GetCollectionsResponse> {
    const res = await this.client.collections.collectionsByUser({
      query: {
        identifier: params.identifier,
        page: params.page,
        limit: params.limit,
        sortBy: params.sortBy,
        sortOrder: params.sortOrder,
        searchText: params.searchText,
      },
    });
    return unwrap<GetCollectionsResponse>(res);
  }

  async getUrlStatusForMyLibrary(
    params: GetUrlStatusForMyLibraryParams,
  ): Promise<GetUrlStatusForMyLibraryResponse> {
    const res = await this.client.cards.urlLibraryStatus({
      query: { url: params.url },
    });
    return unwrap<GetUrlStatusForMyLibraryResponse>(res);
  }

  async getAnnotationStatusForMyLibrary(
    params: GetAnnotationStatusForMyLibraryParams,
  ): Promise<GetAnnotationStatusForMyLibraryResponse> {
    const res = await this.client.cards.annotationLibraryStatus({
      query: { url: params.url, exact: params.exact },
    });
    return unwrap<GetAnnotationStatusForMyLibraryResponse>(res);
  }

  async getLibrariesForUrl(
    params: GetLibrariesForUrlParams,
  ): Promise<GetLibrariesForUrlResponse> {
    const res = await this.client.cards.librariesForUrl({
      query: {
        url: params.url,
        page: params.page,
        limit: params.limit,
        sortBy: params.sortBy,
        sortOrder: params.sortOrder,
      },
    });
    return unwrap<GetLibrariesForUrlResponse>(res);
  }

  async getNoteCardsForUrl(
    params: GetNoteCardsForUrlParams,
  ): Promise<GetNoteCardsForUrlResponse> {
    const res = await this.client.cards.noteCardsForUrl({
      query: {
        url: params.url,
        page: params.page,
        limit: params.limit,
        sortBy: params.sortBy,
        sortOrder: params.sortOrder,
      },
    });
    return unwrap<GetNoteCardsForUrlResponse>(res);
  }

  async getAnnotationsForUrl(
    params: GetAnnotationsForUrlParams,
  ): Promise<GetAnnotationsForUrlResponse> {
    const res = await this.client.cards.annotationsForUrl({
      query: {
        url: params.url,
        page: params.page,
        limit: params.limit,
        sortBy: params.sortBy,
        sortOrder: params.sortOrder,
        authorIds: params.authorIds,
      },
    });
    return unwrap<GetAnnotationsForUrlResponse>(res);
  }

  async getAnnotation(
    params: { cid: string } | { url: string; exact: string },
  ): Promise<GetAnnotationResponse> {
    const query =
      'cid' in params
        ? { cid: params.cid }
        : { url: params.url, exact: params.exact };
    const res = await this.client.cards.getAnnotation({ query });
    return unwrap<GetAnnotationResponse>(res);
  }

  async getNotesForAnnotation(
    params: GetNotesForAnnotationParams,
  ): Promise<GetNotesForAnnotationResponse> {
    const res = await this.client.cards.notesForAnnotation({
      query: {
        url: params.url,
        exact: params.exact,
        page: params.page,
        limit: params.limit,
        sortBy: params.sortBy,
        sortOrder: params.sortOrder,
      },
    });
    return unwrap<GetNotesForAnnotationResponse>(res);
  }

  async getLibrariesForAnnotation(
    params: GetLibrariesForAnnotationParams,
  ): Promise<GetLibrariesForAnnotationResponse> {
    const res = await this.client.cards.librariesForAnnotation({
      query: {
        url: params.url,
        exact: params.exact,
        page: params.page,
        limit: params.limit,
        sortBy: params.sortBy,
        sortOrder: params.sortOrder,
      },
    });
    return unwrap<GetLibrariesForAnnotationResponse>(res);
  }

  async getCollectionsForUrl(
    params: GetCollectionsForUrlParams,
  ): Promise<GetCollectionsForUrlResponse> {
    const res = await this.client.collections.collectionsForUrl({
      query: {
        url: params.url,
        page: params.page,
        limit: params.limit,
        sortBy: params.sortBy,
        sortOrder: params.sortOrder,
      },
    });
    return unwrap<GetCollectionsForUrlResponse>(res);
  }

  async getCollectionsForAnnotation(
    params: GetCollectionsForAnnotationParams,
  ): Promise<GetCollectionsForAnnotationResponse> {
    const res = await this.client.collections.collectionsForAnnotation({
      query: {
        url: params.url,
        exact: params.exact,
        page: params.page,
        limit: params.limit,
        sortBy: params.sortBy,
        sortOrder: params.sortOrder,
      },
    });
    return unwrap<GetCollectionsForAnnotationResponse>(res);
  }

  async getRecommendedCollectionsForUrl(
    params: GetRecommendedCollectionsForUrlParams,
  ): Promise<GetRecommendedCollectionsForUrlResponse> {
    const res = await this.client.collections.recommendedCollectionsForUrl({
      query: {
        url: params.url,
        limit: params.limit,
      },
    });
    return unwrap<GetRecommendedCollectionsForUrlResponse>(res);
  }

  async getSimilarCardsForUrl(
    params: GetSimilarCardsForUrlParams,
  ): Promise<GetSimilarCardsForUrlResponse> {
    const res = await this.client.search.similarUrls({
      query: {
        url: params.url,
        page: params.page,
        limit: params.limit,
        sortBy: params.sortBy,
        sortOrder: params.sortOrder,
        threshold: params.threshold,
        urlType: params.urlType as any,
        cardType: params.cardType,
      },
    });
    return unwrap<GetSimilarCardsForUrlResponse>(res);
  }

  async semanticSearchUrls(
    params: SemanticSearchParams,
  ): Promise<SemanticSearchResponse> {
    const res = await this.client.search.semantic({
      query: {
        query: params.query,
        page: params.page,
        limit: params.limit,
        sortBy: params.sortBy,
        sortOrder: params.sortOrder,
        threshold: params.threshold,
        urlType: params.urlType as any,
        identifier: params.identifier,
        cardType: params.cardType,
      },
    });
    return unwrap<SemanticSearchResponse>(res);
  }

  async searchBskyPosts(
    params: SearchBskyPostsForUrlParams,
  ): Promise<SearchBskyPostsForUrlResponse> {
    const res = await this.client.search.bskyPosts({
      query: {
        q: params.q,
        sort: params.sort,
        since: params.since,
        until: params.until,
        mentions: params.mentions,
        author: params.author,
        lang: params.lang,
        domain: params.domain,
        url: params.url,
        tag: params.tag,
        limit: params.limit,
        cursor: params.cursor,
      },
    });
    return unwrap<SearchBskyPostsForUrlResponse>(res);
  }

  async searchAtProtoAccounts(
    params: SearchAtProtoAccountsParams,
  ): Promise<SearchAtProtoAccountsResponse> {
    const res = await this.client.search.atProtoAccounts({
      query: {
        term: params.term,
        q: params.q,
        limit: params.limit,
        cursor: params.cursor,
      },
    });
    return unwrap<SearchAtProtoAccountsResponse>(res);
  }

  async searchLeafletDocs(
    params: SearchLeafletDocsForUrlParams,
  ): Promise<SearchLeafletDocsForUrlResponse> {
    const res = await this.client.search.leafletDocs({
      query: { url: params.url, limit: params.limit, cursor: params.cursor },
    });
    return unwrap<SearchLeafletDocsForUrlResponse>(res);
  }

  async getRecommendedUrls(
    params: RecommendedUrlsParams,
  ): Promise<RecommendedUrlsResponse> {
    const res = await this.client.search.recommended({
      query: {
        queries: params.queries,
        page: params.page,
        limit: params.limit,
        urlCardWeight: params.urlCardWeight,
        noteWeight: params.noteWeight,
        collectionWeight: params.collectionWeight,
        connectionWeight: params.connectionWeight,
        randomness: params.randomness,
        urlType: params.urlType,
      },
    });
    return unwrap<RecommendedUrlsResponse>(res);
  }

  async getRecommendedUsers(
    params: RecommendedUsersParams,
  ): Promise<RecommendedUsersResponse> {
    const res = await this.client.search.recommendedUsers({
      query: { urls: params.urls },
    });
    return unwrap<RecommendedUsersResponse>(res);
  }

  async getRecommendedCollections(
    params: RecommendedCollectionsParams,
  ): Promise<RecommendedCollectionsResponse> {
    const res = await this.client.search.recommendedCollections({
      query: { urls: params.urls },
    });
    return unwrap<RecommendedCollectionsResponse>(res);
  }

  async getOpenCollectionsWithContributor(
    params: GetOpenCollectionsWithContributorParams,
  ): Promise<GetCollectionsResponse> {
    const res = await this.client.collections.openWithContributor({
      query: {
        identifier: params.identifier,
        page: params.page,
        limit: params.limit,
        sortBy: params.sortBy,
        sortOrder: params.sortOrder,
      },
    });
    return unwrap<GetCollectionsResponse>(res);
  }

  async getFollowingUsers(
    params: GetFollowingUsersParams,
  ): Promise<GetFollowingUsersResponse> {
    const res = await this.client.graph.followingUsers({
      query: {
        identifier: params.identifier,
        page: params.page,
        limit: params.limit,
      },
    });
    return unwrap<GetFollowingUsersResponse>(res);
  }

  async getBskyFollowedUsers(
    params?: GetBskyFollowedUsersParams,
  ): Promise<GetBskyFollowedUsersResponse> {
    const res = await this.client.graph.bskyFollowedUsers({
      query: {
        page: params?.page,
        limit: params?.limit,
      },
    });
    return unwrap<GetBskyFollowedUsersResponse>(res);
  }

  async getFollowers(
    params: GetFollowersParams,
  ): Promise<GetFollowersResponse> {
    const res = await this.client.graph.userFollowers({
      query: {
        identifier: params.identifier,
        page: params.page,
        limit: params.limit,
      },
    });
    return unwrap<GetFollowersResponse>(res);
  }

  async getFollowingCollections(
    params: GetFollowingCollectionsParams,
  ): Promise<GetFollowingCollectionsResponse> {
    const res = await this.client.graph.followingCollections({
      query: {
        identifier: params.identifier,
        page: params.page,
        limit: params.limit,
      },
    });
    return unwrap<GetFollowingCollectionsResponse>(res);
  }

  async getCollectionFollowers(
    params: GetCollectionFollowersParams,
  ): Promise<GetCollectionFollowersResponse> {
    const res = await this.client.collections.collectionFollowers({
      query: {
        collectionId: params.collectionId,
        page: params.page,
        limit: params.limit,
      },
    });
    return unwrap<GetCollectionFollowersResponse>(res);
  }

  async getFollowersCount(
    params: GetFollowersCountParams,
  ): Promise<GetFollowCountResponse> {
    const res = await this.client.graph.userFollowersCount({
      query: { identifier: params.identifier },
    });
    return unwrap<GetFollowCountResponse>(res);
  }

  async getFollowingCollectionsCount(
    params: GetFollowingCollectionsCountParams,
  ): Promise<GetFollowCountResponse> {
    const res = await this.client.graph.followingCollectionsCount({
      query: { identifier: params.identifier },
    });
    return unwrap<GetFollowCountResponse>(res);
  }

  async getCollectionFollowersCount(
    params: GetCollectionFollowersCountParams,
  ): Promise<GetFollowCountResponse> {
    const res = await this.client.collections.collectionFollowersCount({
      query: { collectionId: params.collectionId },
    });
    return unwrap<GetFollowCountResponse>(res);
  }

  async getCollectionContributors(
    params: GetCollectionContributorsParams,
  ): Promise<GetCollectionContributorsResponse> {
    const res = await this.client.collections.collectionContributors({
      query: {
        collectionId: params.collectionId,
        page: params.page,
        limit: params.limit,
      },
    });
    return unwrap<GetCollectionContributorsResponse>(res);
  }

  async getConnectionsForUrl(
    params: GetConnectionsForUrlParams,
  ): Promise<GetConnectionsForUrlResponse> {
    const res = await this.client.connections.connectionsForUrl({
      query: {
        url: params.url,
        direction: params.direction,
        page: params.page,
        limit: params.limit,
        sortBy: params.sortBy,
        sortOrder: params.sortOrder,
        connectionTypes: params.connectionTypes,
        anchorType: params.anchorType,
      },
    });
    return unwrap<GetConnectionsForUrlResponse>(res);
  }

  async getConnectionsForAnnotation(
    params: GetConnectionsForAnnotationParams,
  ): Promise<GetConnectionsForAnnotationResponse> {
    const res = await this.client.connections.connectionsForAnnotation({
      query: {
        url: params.url,
        exact: params.exact,
        direction: params.direction,
        page: params.page,
        limit: params.limit,
        sortBy: params.sortBy,
        sortOrder: params.sortOrder,
        connectionTypes: params.connectionTypes,
      },
    });
    return unwrap<GetConnectionsForAnnotationResponse>(res);
  }

  async getConnections(
    params: GetConnectionsParams,
  ): Promise<GetConnectionsResponse> {
    const res = await this.client.connections.connectionsByUser({
      query: {
        identifier: params.identifier,
        page: params.page,
        limit: params.limit,
        sortBy: params.sortBy,
        sortOrder: params.sortOrder,
        connectionTypes: params.connectionTypes,
      },
    });
    return unwrap<GetConnectionsResponse>(res);
  }

  async searchUrls(params: SearchCardsParams): Promise<SearchCardsResponse> {
    const res = await this.client.cards.searchCards({
      query: {
        searchQuery: params.searchQuery,
        page: params.page,
        limit: params.limit,
        sortBy: params.sortBy,
        sortOrder: params.sortOrder,
        urlType: params.urlType,
        cardType: params.cardType,
      },
    });
    return unwrap<SearchCardsResponse>(res);
  }

  async getUserGraphData(params: {
    identifier: string;
    page?: number;
    limit?: number;
  }): Promise<GetGraphDataResponse> {
    const res = await this.client.graph.userGraphData({
      query: {
        identifier: params.identifier,
        page: params.page,
        limit: params.limit,
      },
    });
    return unwrap<GetGraphDataResponse>(res);
  }

  async getUrlGraphData(
    params: GetUrlGraphDataParams,
  ): Promise<GetGraphDataResponse> {
    const res = await this.client.graph.urlGraphData({
      query: { url: params.url, depth: params.depth },
    });
    return unwrap<GetGraphDataResponse>(res);
  }

  async getMySubscriptions(
    params?: GetMySubscriptionsParams,
  ): Promise<GetMySubscriptionsResponse> {
    const res = await this.client.graph.getMySubscriptions({
      query: {
        targetType: params?.targetType,
        page: params?.page,
        limit: params?.limit,
      },
    });
    return unwrap<GetMySubscriptionsResponse>(res);
  }

  async getGraphData(
    params?: GetGraphDataParams,
  ): Promise<GetGraphDataResponse> {
    const useMockData = process.env.NEXT_PUBLIC_USE_MOCK_GRAPH_DATA === 'true';

    if (useMockData) {
      const { generateMockGraphData, MOCK_GRAPH_PRESETS } =
        await import('./mockGraphData');

      const mockData = generateMockGraphData(MOCK_GRAPH_PRESETS.large);

      await new Promise((resolve) => setTimeout(resolve, 500));

      const page = params?.page || 1;
      const limit = params?.limit || 300;
      const offset = (page - 1) * limit;
      const totalCount = mockData.nodes.length;
      const totalPages = Math.ceil(totalCount / limit);
      const hasMore = page < totalPages;

      const paginatedNodes = mockData.nodes.slice(offset, offset + limit);
      const loadedNodeIds = new Set(paginatedNodes.map((n) => n.id));
      const filteredEdges = mockData.edges.filter(
        (e) => loadedNodeIds.has(e.source) && loadedNodeIds.has(e.target),
      );

      return {
        nodes: paginatedNodes,
        edges: filteredEdges,
        pagination: {
          currentPage: page,
          totalPages,
          totalCount,
          hasMore,
          limit,
        },
      };
    }

    const res = await this.client.graph.graphData({
      query: { page: params?.page, limit: params?.limit },
    });
    return unwrap<GetGraphDataResponse>(res);
  }
}
