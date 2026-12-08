import { NoSessionError } from '@/api-client/errors';
import { logoutUser, verifySessionOnClient } from '@/lib/auth/dal';
import { createSembleClient } from '@/services/client.apiClient';
import {
  CardSortField,
  CollectionAccessType,
  CollectionSortField,
  SortOrder,
  UrlType,
} from '@semble/types';
import { cache } from 'react';

interface PageParams {
  page?: number;
  limit?: number;
  cardSortBy?: CardSortField;
  collectionSortBy?: CollectionSortField;
}

interface SearchParams {
  sortBy?: string;
  sortOrder?: SortOrder;
  searchText?: string;
  urlType?: UrlType;
  cardTypes?: ('URL' | 'ANNOTATION')[];
  handleOrDid?: string;
  accessType?: CollectionAccessType;
  identifier?: string;
}

export const getCollectionsForUrl = cache(
  async (url: string, params?: PageParams & { sortOrder?: SortOrder }) => {
    const client = createSembleClient();
    const response = await client.getCollectionsForUrl({
      url,
      page: params?.page,
      limit: params?.limit,
      sortBy: params?.collectionSortBy,
      sortOrder: params?.sortOrder,
    });

    // Temp fix: filter out collections without uri
    // CollectionCard does getRecordKey(collection.uri!!), so an entry without
    // a uri would render a broken link.
    return {
      ...response,
      collections: response.collections.filter(
        (collection) => collection.uri !== undefined,
      ),
    };
  },
);

export const getCollectionsForAnnotation = cache(
  async (
    url: string,
    exact: string,
    params?: PageParams & { sortOrder?: SortOrder },
  ) => {
    const client = createSembleClient();
    const response = await client.getCollectionsForAnnotation({
      url,
      exact,
      page: params?.page,
      limit: params?.limit,
      sortBy: params?.collectionSortBy,
      sortOrder: params?.sortOrder,
    });

    // Temp fix: filter out collections without uri (see getCollectionsForUrl)
    return {
      ...response,
      collections: response.collections.filter(
        (collection) => collection.uri !== undefined,
      ),
    };
  },
);

export const getCollections = cache(
  async (handleOrDid: string, params?: PageParams & SearchParams) => {
    const client = createSembleClient();
    const response = await client.getCollections({
      identifier: handleOrDid,
      limit: params?.limit,
      page: params?.page,
      sortBy: params?.collectionSortBy,
      sortOrder: params?.sortOrder,
      searchText: params?.searchText,
    });

    // Temp fix: filter out collections without uri
    return {
      ...response,
      collections: response.collections.filter(
        (collection) => collection.uri !== undefined,
      ),
    };
  },
);

export const getRecommendedCollectionsForUrl = cache(
  async (params: { url: string; limit?: number }) => {
    const session = await verifySessionOnClient({ redirectOnFail: true });
    if (!session) throw new NoSessionError();
    const client = createSembleClient();
    const response = await client.getRecommendedCollectionsForUrl({
      url: params.url,
      limit: params.limit,
    });

    // Temp fix: filter out collections without uri
    return {
      myCollections: response.myCollections.filter(
        (collection) => collection.uri !== undefined,
      ),
      openCollections: response.openCollections.filter(
        (collection) => collection.uri !== undefined,
      ),
    };
  },
);

export const getMyCollections = cache(
  async (params?: PageParams & SearchParams) => {
    const session = await verifySessionOnClient({ redirectOnFail: true });
    if (!session) throw new NoSessionError();
    const client = createSembleClient();
    const response = await client.getMyCollections({
      page: params?.page,
      limit: params?.limit,
      sortBy: params?.collectionSortBy,
      sortOrder: params?.sortOrder,
      searchText: params?.searchText,
    });

    // Temp fix: filter out collections without uri
    return {
      ...response,
      collections: response.collections.filter(
        (collection) => collection.uri !== undefined,
      ),
    };
  },
);

export const getMyGemCollections = cache(
  async (params?: PageParams & SearchParams) => {
    const client = createSembleClient();
    const response = await client.getMyCollections({
      page: params?.page,
      limit: params?.limit,
      sortBy: params?.collectionSortBy,
      sortOrder: params?.sortOrder,
      searchText: params?.searchText,
    });

    // Temp fix: filter out collections without uri
    return {
      ...response,
      collections: response.collections.filter(
        (collection) => collection.uri !== undefined,
      ),
    };
  },
);

export const createCollection = cache(
  async (newCollection: {
    name: string;
    description: string;
    accessType: CollectionAccessType;
  }) => {
    const session = await verifySessionOnClient({ redirectOnFail: true });
    if (!session) throw new NoSessionError();
    const client = createSembleClient();

    const response = await client.createCollection(newCollection);

    return response;
  },
);

export const deleteCollection = cache(async (id: string) => {
  const session = await verifySessionOnClient({ redirectOnFail: true });
  if (!session) throw new NoSessionError();
  const client = createSembleClient();

  const response = await client.deleteCollection({ collectionId: id });

  return response;
});

export const updateCollection = cache(
  async (collection: {
    collectionId: string;
    rkey: string;
    name: string;
    description?: string;
    accessType?: CollectionAccessType;
  }) => {
    const session = await verifySessionOnClient({ redirectOnFail: true });
    if (!session) throw new NoSessionError();
    const client = createSembleClient();

    const response = await client.updateCollection(collection);

    return response;
  },
);

export const getCollectionPage = cache(
  async (
    collectionId: string,
    params?: PageParams & Pick<SearchParams, 'cardTypes'>,
  ) => {
    const client = createSembleClient();
    const response = await client.getCollectionPage(collectionId, {
      page: params?.page,
      limit: params?.limit,
      cardTypes: params?.cardTypes,
    });

    return response;
  },
);

export const getCollectionPageByAtUri = cache(
  async ({
    recordKey,
    handle,
    params,
  }: {
    recordKey: string;
    handle: string;
    params?: PageParams & SearchParams;
  }) => {
    const client = createSembleClient();
    const response = await client.getCollectionPageByAtUri({
      recordKey,
      handle,
      page: params?.page,
      limit: params?.limit,
      sortBy: params?.cardSortBy,
      sortOrder: params?.sortOrder,
      urlType: params?.urlType,
      cardTypes: params?.cardTypes,
    });

    return response;
  },
);

export const searchCollections = cache(
  async (params?: PageParams & SearchParams) => {
    const client = createSembleClient();
    const response = await client.searchCollections({
      page: params?.page,
      limit: params?.limit,
      sortBy: params?.collectionSortBy,
      sortOrder: params?.sortOrder,
      searchText: params?.searchText,
      accessType: params?.accessType,
      identifier: params?.identifier,
    });

    // Temp fix: filter out collections without uri
    return {
      ...response,
      collections: response.collections.filter(
        (collection) => collection.uri !== undefined,
      ),
    };
  },
);

export const getOpenCollectionsWithContributor = cache(
  async (params?: PageParams & { identifier: string }) => {
    const client = createSembleClient();
    const response = await client.getOpenCollectionsWithContributor({
      identifier: params?.identifier || '',
      page: params?.page,
      limit: params?.limit,
      sortBy: params?.collectionSortBy,
    });

    // temp fix: filter out collections without uri
    return {
      ...response,
      collections: response.collections.filter((c) => !!c.uri),
    };
  },
);

export const getCollectionContributors = cache(
  async (collectionId: string, params?: PageParams) => {
    const client = createSembleClient();
    const response = await client.getCollectionContributors({
      collectionId,
      page: params?.page,
      limit: params?.limit,
    });
    return response;
  },
);

export const getRecommendedCollections = async (urls: string[]) => {
  const client = createSembleClient();
  return client.getRecommendedCollections({ urls });
};
