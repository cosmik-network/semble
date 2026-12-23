import {
  CardSortField,
  CollectionAccessType,
  CollectionSortField,
  SortOrder,
  UrlType,
} from '@semble/types';

export const collectionKeys = {
  all: () => ['collections'] as const,
  collection: (id: string) => [...collectionKeys.all(), id] as const,
  preview: (handle: string, rkey: string) =>
    [...collectionKeys.all(), 'preview', handle, rkey] as const,
  mine: (limit?: number, query?: string) =>
    [...collectionKeys.all(), 'mine', query, limit] as const,
  openWithContributor: (
    identifier: string,
    limit?: number,
    sortBy?: CollectionSortField,
  ) =>
    [
      ...collectionKeys.all(),
      'openWithContributor',
      identifier,
      limit,
      sortBy,
    ] as const,
  search: (
    searchText?: string,
    limit?: number,
    sortBy?: string,
    accessType?: CollectionAccessType,
    identifier?: string,
    sortOrder?: SortOrder,
  ) =>
    [
      ...collectionKeys.all(),
      'search',
      searchText,
      limit,
      sortBy,
      accessType,
      identifier,
      sortOrder,
    ] as const,
  bySembleUrl: (url: string) => [...collectionKeys.all(), url],
  forAnnotation: (
    url: string,
    exact: string,
    limit?: number,
    sortBy?: CollectionSortField,
  ) =>
    [
      ...collectionKeys.all(),
      'forAnnotation',
      url,
      exact,
      limit,
      sortBy,
    ] as const,
  recommended: (urls: string[]) =>
    [...collectionKeys.all(), 'recommended', ...urls] as const,
  recommendedForUrl: (url: string, limit?: number) =>
    [...collectionKeys.all(), 'recommendedForUrl', url, limit] as const,
  infinite: (
    id?: string,
    limit?: number,
    sortBy?: CollectionSortField | CardSortField,
    sortOrder?: SortOrder,
    query?: string,
    urlType?: UrlType,
    cardTypes?: ('URL' | 'ANNOTATION')[],
  ) => [
    ...collectionKeys.all(),
    'infinite',
    id,
    limit,
    sortBy,
    sortOrder,
    query,
    urlType,
    cardTypes,
  ],
};
