import type { SearchScope } from '@/features/search/lib/searchScope';
import type { LinkSearchCardType } from './queries/useScopedLinkSearch';
import { CardSortField, SortOrder, UrlType } from '@semble/types';
import { RankingWeights } from './types/rankingWeights';

export const cardKeys = {
  all: () => ['cards'] as const,
  card: (id: string) => [...cardKeys.all(), id] as const,
  byUrl: (url: string) => [...cardKeys.all(), url] as const,
  mine: (limit?: number, cardTypes?: ('URL' | 'ANNOTATION')[]) =>
    [...cardKeys.all(), 'mine', limit, cardTypes] as const,
  search: (query: string) => [...cardKeys.all(), 'search', query],
  linkSearch: (
    scope: SearchScope,
    query: string,
    cardType: LinkSearchCardType,
  ) => [...cardKeys.all(), 'link search', scope, query, cardType] as const,
  bySembleUrl: (url: string) => [...cardKeys.all(), url],
  libraries: (id: string) => [...cardKeys.all(), 'libraries', id],
  infinite: (
    didOrHandle?: string,
    limit?: number,
    sortBy?: CardSortField,
    sortOrder?: SortOrder,
    urlType?: UrlType,
    uncollected?: boolean,
    searchText?: string,
    cardTypes?: ('URL' | 'ANNOTATION')[],
  ) => [
    ...cardKeys.all(),
    'infinite',
    didOrHandle,
    limit,
    sortBy,
    sortOrder,
    urlType,
    uncollected,
    searchText,
    cardTypes,
  ],
  urlMetadata: (url: string, options?: { includeStats?: boolean }) =>
    [...cardKeys.all(), 'metadata', url, options] as const,
  // The single-annotation view for a passage (by its content ID)
  annotation: (cid: string) => [...cardKeys.all(), 'annotation', cid] as const,
  annotationsForUrlAll: (url: string) =>
    [...cardKeys.all(), 'annotationsForUrl', url, 'all'] as const,
  annotationsForUrlInfinite: (
    url: string,
    limit?: number,
    sortBy?: CardSortField,
    sortOrder?: SortOrder,
    authorIds?: string[],
  ) =>
    [
      ...cardKeys.all(),
      'annotationsForUrl',
      url,
      'infinite',
      limit,
      sortBy,
      sortOrder,
      authorIds,
    ] as const,
  annotationNotesInfinite: (
    url: string,
    exact: string,
    limit?: number,
    sortBy?: CardSortField,
    sortOrder?: SortOrder,
  ) =>
    [
      ...cardKeys.all(),
      'annotationNotes',
      url,
      exact,
      'infinite',
      limit,
      sortBy,
      sortOrder,
    ] as const,
  /** The first page of a passage's libraries, for a quick preview */
  annotationLibrariesPreview: (url: string, exact: string) =>
    [...cardKeys.all(), 'annotationLibraries', url, exact, 'preview'] as const,
  annotationLibrariesInfinite: (
    url: string,
    exact: string,
    limit?: number,
    sortBy?: CardSortField,
    sortOrder?: SortOrder,
  ) =>
    [
      ...cardKeys.all(),
      'annotationLibraries',
      url,
      exact,
      'infinite',
      limit,
      sortBy,
      sortOrder,
    ] as const,
  // The subset of a URL's stats a card in a list can show: save/connect counts
  // and the reader's own status. Deliberately separate from urlMetadata, which
  // holds the authoritative full stats the semble and collection tabs read — a
  // list only knows this subset, so seeding it into urlMetadata would mean
  // padding the rest with zeros the tabs would then display.
  urlStatuses: () => [...cardKeys.all(), 'url-status'] as const,
  urlStatus: (url: string) => [...cardKeys.urlStatuses(), url] as const,
  // Whether the reader has saved this passage (url + exact text) and which of
  // their collections hold it — mirrors urlStatus for annotations
  annotationStatuses: () => [...cardKeys.all(), 'annotation-status'] as const,
  annotationStatus: (url: string, exact: string) =>
    [...cardKeys.annotationStatuses(), url, exact] as const,
  // Deliberately NOT under cardKeys.all(): saving or connecting invalidates
  // that whole prefix, which would refetch the recommendations and reshuffle
  // the list under the user. Individual cards refresh their own state via
  // cardKeys.urlMetadata instead.
  recommended: () => ['recommended-cards'] as const,
  // Outside cardKeys.all() for the same reason as recommended() above, except
  // here the cost is refetching every loaded page mid-scroll.
  searchResults: () => ['card-search'] as const,
  searchResultsInfinite: (
    searchQuery: string,
    limit?: number,
    sortBy?: CardSortField,
    sortOrder?: SortOrder,
    urlType?: UrlType,
  ) =>
    [
      ...cardKeys.searchResults(),
      'infinite',
      searchQuery,
      limit,
      sortBy,
      sortOrder,
      urlType,
    ] as const,
  // Weights are part of the key so adjusting one refetches the re-ranked list
  // instead of showing the previously cached order. `nonce` does the same for
  // a caller that wants a fresh pick with unchanged queries and weights.
  recommendedInfinite: (
    queries: string[],
    limit?: number,
    weights?: Partial<RankingWeights>,
    nonce?: number,
    urlType?: UrlType,
  ) =>
    [
      ...cardKeys.recommended(),
      'infinite',
      limit,
      weights ?? null,
      nonce ?? 0,
      urlType ?? null,
      ...queries,
    ] as const,
};
