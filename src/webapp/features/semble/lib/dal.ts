import { createSembleClient } from '@/services/client.apiClient';
import { CardSortField, SortOrder, UrlType } from '@semble/types';
import { cache } from 'react';

interface PageParams {
  page?: number;
  limit?: number;
  urlType?: UrlType;
}

interface CardSortParams {
  sortBy?: CardSortField;
  sortOrder?: SortOrder;
}

interface SimilarUrlsParams extends PageParams {
  threshold?: number;
  cardType?: 'URL' | 'ANNOTATION';
}

export const getLibrariesForUrl = cache(
  async (url: string, params?: PageParams & CardSortParams) => {
    const client = createSembleClient();
    const response = await client.getLibrariesForUrl({
      url,
      page: params?.page,
      limit: params?.limit,
      sortBy: params?.sortBy,
      sortOrder: params?.sortOrder,
    });

    return response;
  },
);

export const getSimilarCardsForUrl = cache(
  async (url: string, params?: SimilarUrlsParams & PageParams) => {
    const client = createSembleClient();
    const response = await client.getSimilarCardsForUrl({
      url,
      page: params?.page,
      limit: params?.limit,
      threshold: params?.threshold,
      urlType: params?.urlType,
      cardType: params?.cardType,
    });

    return response;
  },
);
