import { NoSessionError } from '@/api-client/errors';
import { verifySessionOnClient } from '@/lib/auth/dal';
import { createSembleClient } from '@/services/client.apiClient';
import {
  CardSortField,
  GetUrlMetadataParams,
  SortOrder,
  UrlType,
  TextQuoteSelector,
} from '@semble/types';
import { cache } from 'react';
import { RankingWeights } from './types/rankingWeights';

interface PageParams {
  page?: number;
  limit?: number;
  cardSortBy?: CardSortField;
  cardSortOrder?: SortOrder;
  urlType?: UrlType;
  uncollected?: boolean;
  searchText?: string;
  cardTypes?: ('URL' | 'ANNOTATION')[];
}

// `cache` matches arguments by identity, so key on primitives: every caller
// passes a fresh params object, which would otherwise never dedupe.
const getUrlMetadataCached = cache(
  async (url: string, includeStats: boolean | undefined) => {
    const client = createSembleClient();
    return client.getUrlMetadata({ url, includeStats });
  },
);

export const getUrlMetadata = (params: GetUrlMetadataParams) =>
  getUrlMetadataCached(params.url, params.includeStats);

export const getAnnotationsForUrl = cache(
  async (url: string, params?: PageParams & { authorIds?: string[] }) => {
    const client = createSembleClient();
    const response = await client.getAnnotationsForUrl({
      url,
      page: params?.page,
      limit: params?.limit,
      sortBy: params?.cardSortBy,
      sortOrder: params?.cardSortOrder,
      authorIds: params?.authorIds,
    });
    return response;
  },
);

export const getNotesForAnnotation = cache(
  async (url: string, exact: string, params?: PageParams) => {
    const client = createSembleClient();
    const response = await client.getNotesForAnnotation({
      url,
      exact,
      page: params?.page,
      limit: params?.limit,
      sortBy: params?.cardSortBy,
      sortOrder: params?.cardSortOrder,
    });
    return response;
  },
);

export const getLibrariesForAnnotation = cache(
  async (url: string, exact: string, params?: PageParams) => {
    const client = createSembleClient();
    const response = await client.getLibrariesForAnnotation({
      url,
      exact,
      page: params?.page,
      limit: params?.limit,
      sortBy: params?.cardSortBy,
      sortOrder: params?.cardSortOrder,
    });
    return response;
  },
);

export const getCardFromMyLibrary = cache(async (url: string) => {
  const session = await verifySessionOnClient({ redirectOnFail: true });
  if (!session) throw new NoSessionError();
  const client = createSembleClient();
  const response = await client.getUrlStatusForMyLibrary({ url: url });

  return response;
});

export const getAnnotationFromMyLibrary = cache(
  async (url: string, exact: string) => {
    const session = await verifySessionOnClient({ redirectOnFail: true });
    if (!session) throw new NoSessionError();
    const client = createSembleClient();
    const response = await client.getAnnotationStatusForMyLibrary({
      url,
      exact,
    });

    return response;
  },
);

export const getAnnotation = cache(async (cid: string) => {
  const client = createSembleClient();
  const response = await client.getAnnotation({ cid });

  return response;
});

export const getMyUrlCards = cache(async (params?: PageParams) => {
  const session = await verifySessionOnClient({ redirectOnFail: true });
  if (!session) throw new NoSessionError();
  const client = createSembleClient();
  const response = await client.getMyUrlCards({
    page: params?.page,
    limit: params?.limit,
    searchText: params?.searchText,
    cardTypes: params?.cardTypes,
  });

  return response;
});

export const addUrlToLibrary = cache(
  async (
    url: string,
    {
      note,
      collectionIds,
      viaCardId,
    }: { note?: string; collectionIds?: string[]; viaCardId?: string },
  ) => {
    const session = await verifySessionOnClient({ redirectOnFail: true });
    if (!session) throw new NoSessionError();
    const client = createSembleClient();
    return client.addUrlToLibrary({
      url: url,
      note: note,
      collectionIds: collectionIds,
      viaCardId: viaCardId,
    });
  },
);

export const addAnnotationToLibrary = cache(
  async (
    url: string,
    selectors: TextQuoteSelector[],
    {
      note,
      collectionIds,
      viaCardId,
    }: { note?: string; collectionIds?: string[]; viaCardId?: string },
  ) => {
    const session = await verifySessionOnClient({ redirectOnFail: true });
    if (!session) throw new NoSessionError();
    const client = createSembleClient();
    return client.addAnnotationToLibrary({
      url,
      selectors,
      note,
      collectionIds,
      viaCardId,
    });
  },
);

export const updateAnnotationAssociations = cache(
  async ({
    cardId,
    note,
    addToCollectionIds,
    removeFromCollectionIds,
    viaCardId,
  }: {
    cardId: string;
    note?: string;
    addToCollectionIds?: string[];
    removeFromCollectionIds?: string[];
    viaCardId?: string;
  }) => {
    const session = await verifySessionOnClient({ redirectOnFail: true });
    if (!session) throw new NoSessionError();
    const client = createSembleClient();
    return client.updateAnnotationAssociations({
      cardId,
      note,
      addToCollections: addToCollectionIds,
      removeFromCollections: removeFromCollectionIds,
      viaCardId,
    });
  },
);

export const getUrlCardView = cache(async (id: string) => {
  const client = createSembleClient();
  const response = await client.getUrlCardView(id);

  return response;
});

export const getUrlCards = cache(
  async (didOrHandle: string, params?: PageParams) => {
    const client = createSembleClient();
    const response = await client.getUrlCards({
      identifier: didOrHandle,
      page: params?.page,
      limit: params?.limit,
      sortBy: params?.cardSortBy,
      sortOrder: params?.cardSortOrder,
      urlType: params?.urlType,
      uncollected: params?.uncollected,
      searchText: params?.searchText,
      cardTypes: params?.cardTypes,
    });

    return response;
  },
);

export const removeCardFromCollection = cache(
  async ({
    cardId,
    collectionIds,
  }: {
    cardId: string;
    collectionIds: string[];
  }) => {
    const session = await verifySessionOnClient({ redirectOnFail: true });
    if (!session) throw new NoSessionError();
    const client = createSembleClient();
    return client.removeCardFromCollection({
      cardId,
      collectionIds,
    });
  },
);

export const removeCardFromLibrary = cache(async (cardId: string) => {
  const session = await verifySessionOnClient({ redirectOnFail: true });
  if (!session) throw new NoSessionError();
  const client = createSembleClient();
  return client.removeCardFromLibrary({ cardId });
});

export const getLibrariesForCard = cache(async (cardId: string) => {
  const session = await verifySessionOnClient({ redirectOnFail: true });
  if (!session) throw new NoSessionError();
  const client = createSembleClient();
  const response = await client.getLibrariesForCard(cardId);

  return response;
});

export const getRecommendedUrls = async (params?: {
  queries?: string[];
  page?: number;
  limit?: number;
  weights?: Partial<RankingWeights>;
  urlType?: UrlType;
}) => {
  const client = createSembleClient();
  return client.getRecommendedUrls({
    queries: params?.queries?.length ? params.queries : undefined,
    page: params?.page,
    limit: params?.limit,
    urlType: params?.urlType,
    ...params?.weights,
  });
};
