import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import {
  paths,
  UrlTypeSchema,
  AddUrlToLibraryRequestSchema,
  AddUrlToLibraryResponseSchema,
  AddAnnotationToLibraryRequestSchema,
  AddAnnotationToLibraryResponseSchema,
  AddCardToLibraryRequestSchema,
  AddCardToLibraryResponseSchema,
  AddCardToCollectionRequestSchema,
  AddCardToCollectionResponseSchema,
  UpdateUrlCardAssociationsRequestSchema,
  UpdateUrlCardAssociationsResponseSchema,
  UpdateAnnotationCardAssociationsRequestSchema,
  UpdateAnnotationCardAssociationsResponseSchema,
  GetCardsResponseSchema,
  SearchCardsResponseSchema,
  GetUrlMetadataParamsSchema,
  GetUrlMetadataResponseSchema,
  GetBatchUrlStatsRequestSchema,
  GetBatchUrlStatsResponseSchema,
  GetUrlStatusForMyLibraryParamsSchema,
  GetUrlStatusForMyLibraryResponseSchema,
  GetAnnotationStatusForMyLibraryParamsSchema,
  GetAnnotationStatusForMyLibraryResponseSchema,
  GetLibrariesForUrlParamsSchema,
  GetLibrariesForUrlResponseSchema,
  GetNoteCardsForUrlParamsSchema,
  GetNoteCardsForUrlResponseSchema,
  GetAnnotationsForUrlParamsSchema,
  GetAnnotationsForUrlResponseSchema,
  GetAnnotationParamsSchema,
  GetAnnotationResponseSchema,
  GetNotesForAnnotationParamsSchema,
  GetNotesForAnnotationResponseSchema,
  GetLibrariesForAnnotationParamsSchema,
  GetLibrariesForAnnotationResponseSchema,
  GetUrlCardViewResponseSchema,
  GetLibrariesForCardResponseSchema,
  UpdateNoteCardRequestSchema,
  UpdateNoteCardResponseSchema,
  RemoveCardFromLibraryRequestSchema,
  RemoveCardFromLibraryResponseSchema,
  RemoveCardFromCollectionRequestSchema,
  RemoveCardFromCollectionResponseSchema,
} from '@semble/types';
import { CoercedPaginatedCardSortedQuery } from './shared';
import { CardTypesParamSchema } from '@semble/types';

const c = initContract();

export const cardsContract = c.router(
  {
    addUrlToLibrary: {
      method: 'POST',
      path: paths.addUrlToLibrary,
      body: AddUrlToLibraryRequestSchema,
      responses: { 200: AddUrlToLibraryResponseSchema },
      summary: 'Add a URL to library',
      description:
        "Saves a URL as a URL card in the authenticated user's library.",
    },
    addAnnotationToLibrary: {
      method: 'POST',
      path: paths.addAnnotationToLibrary,
      body: AddAnnotationToLibraryRequestSchema,
      responses: { 200: AddAnnotationToLibraryResponseSchema },
      summary: 'Add an annotation to library',
      description:
        "Saves a passage annotation (text quote selector with optional note) on a URL in the authenticated user's library, publishing it as an annotation record (at.margin.note in production). The source URL is saved to the library if it isn't already.",
    },
    addCardToLibrary: {
      method: 'POST',
      path: paths.addCardToLibrary,
      body: AddCardToLibraryRequestSchema,
      responses: { 200: AddCardToLibraryResponseSchema },
      summary: 'Add an existing card to library',
      description:
        "Adds an existing card (by ID) to the authenticated user's library.",
      metadata: { internal: true } as const,
    },
    addCardToCollection: {
      method: 'POST',
      path: paths.addCardToCollection,
      body: AddCardToCollectionRequestSchema,
      responses: { 200: AddCardToCollectionResponseSchema },
      summary: 'Add a card to a collection',
      description:
        'Adds a card to a collection the authenticated user can write to.',
      metadata: { internal: true } as const,
    },
    urlCardAssociations: {
      method: 'POST',
      path: paths.urlCardAssociations,
      body: UpdateUrlCardAssociationsRequestSchema,
      responses: { 200: UpdateUrlCardAssociationsResponseSchema },
      summary: 'Update URL card associations',
      description:
        'Add or remove the card to/from collections. Add a note to the URL card or update the existing note.',
    },
    annotationCardAssociations: {
      method: 'POST',
      path: paths.annotationCardAssociations,
      body: UpdateAnnotationCardAssociationsRequestSchema,
      responses: { 200: UpdateAnnotationCardAssociationsResponseSchema },
      summary: 'Update annotation card associations',
      description:
        'Add or remove the annotation card to/from collections. Set or clear the annotation note.',
    },
    myCards: {
      method: 'GET',
      path: paths.myCards,
      query: CoercedPaginatedCardSortedQuery.extend({
        urlType: UrlTypeSchema.optional(),
        uncollected: z.coerce.boolean().optional(),
        searchText: z.string().optional(),
        cardTypes: CardTypesParamSchema,
      }),
      responses: { 200: GetCardsResponseSchema },
      summary: 'List my library cards',
      description:
        "Returns a paginated list of cards in the authenticated user's library — URL cards, plus annotation cards when `cardTypes` includes ANNOTATION. When `searchText` is provided, results are filtered to cards whose title, description, URL, note, or highlighted passage match all whitespace-separated tokens (case-insensitive).",
    },
    urlMetadata: {
      method: 'GET',
      path: paths.urlMetadata,
      query: GetUrlMetadataParamsSchema.extend({
        includeStats: z.coerce.boolean().optional(),
      }),
      responses: { 200: GetUrlMetadataResponseSchema },
      summary: 'Get URL metadata and optional Semble stats',
      description:
        'Fetches title, description, and other metadata for a given URL. Can optionally include aggregated Semble stats for the URL, such as total saves and collection counts.',
    },
    batchUrlStats: {
      method: 'POST',
      path: paths.batchUrlStats,
      body: GetBatchUrlStatsRequestSchema,
      responses: { 200: GetBatchUrlStatsResponseSchema },
      summary: 'Get Semble stats for multiple URLs',
      description:
        'Returns aggregated Semble stats (saves, notes, annotations, collections, connections) for up to 100 URLs without fetching URL metadata. Results are in request order and deduplicated; invalid URLs are omitted. Authenticated callers also get whether each URL is in their library or connected by them.',
    },
    urlLibraryStatus: {
      method: 'GET',
      path: paths.urlLibraryStatus,
      query: GetUrlStatusForMyLibraryParamsSchema,
      responses: { 200: GetUrlStatusForMyLibraryResponseSchema },
      summary: 'Check if a given URL has been saved to your library',
      description:
        "Returns whether a URL is already saved in the authenticated user's library, along with all collections the user added it to.",
    },
    annotationLibraryStatus: {
      method: 'GET',
      path: paths.annotationLibraryStatus,
      query: GetAnnotationStatusForMyLibraryParamsSchema,
      responses: { 200: GetAnnotationStatusForMyLibraryResponseSchema },
      summary: 'Check if a given annotation has been saved to your library',
      description:
        'Returns whether the authenticated user has an annotation card matching the passage (url + exact text), along with the card and all collections the user added it to.',
    },
    librariesForUrl: {
      method: 'GET',
      path: paths.librariesForUrl,
      query: CoercedPaginatedCardSortedQuery.extend({
        url: z.string(),
      }),
      responses: { 200: GetLibrariesForUrlResponseSchema },
      summary: 'Get users who have saved a URL to their library',
      description:
        'Returns a paginated list of users who have saved a given URL to their library, including the URL Card of each user.',
    },
    noteCardsForUrl: {
      method: 'GET',
      path: paths.noteCardsForUrl,
      query: CoercedPaginatedCardSortedQuery.extend({
        url: z.string(),
      }),
      responses: { 200: GetNoteCardsForUrlResponseSchema },
      summary: 'Get notes for a URL',
      description:
        'Returns a paginated list of all notes that are added to a given URL.',
    },
    annotationsForUrl: {
      method: 'GET',
      path: paths.annotationsForUrl,
      query: CoercedPaginatedCardSortedQuery.extend({
        url: z.string(),
        // Accept a single value or an array; normalize to an array
        authorIds: z
          .union([z.string(), z.array(z.string())])
          .optional()
          .transform((val) => (val === undefined ? undefined : [val].flat())),
      }),
      responses: { 200: GetAnnotationsForUrlResponseSchema },
      summary: 'Get annotations for a URL',
      description:
        'Returns a paginated list of all annotation cards made on a given URL. Pass authorIds to restrict results to cards by those authors; passages keep entity-level counts across all authors.',
    },
    getAnnotation: {
      method: 'GET',
      path: paths.getAnnotation,
      query: GetAnnotationParamsSchema,
      responses: { 200: GetAnnotationResponseSchema },
      summary: 'Get an annotation by passage',
      description:
        "Returns the annotation view for a passage, looked up either by its stable content ID (cid) or by the URL and the normalized exact text of the TextQuoteSelector, along with the passage's stats (collection and note counts). Stats are entity-level: aggregated across every annotation card matching the passage. The annotation view and stats are omitted when no card matches.",
    },
    notesForAnnotation: {
      method: 'GET',
      path: paths.notesForAnnotation,
      query: CoercedPaginatedCardSortedQuery.extend({
        url: z.string(),
        exact: z.string(),
      }),
      responses: { 200: GetNotesForAnnotationResponseSchema },
      summary: 'Get notes for an annotation',
      description:
        'Returns the notes of all annotation cards matching a passage — matched on the URL and the normalized exact text of the TextQuoteSelector.',
    },
    librariesForAnnotation: {
      method: 'GET',
      path: paths.librariesForAnnotation,
      query: CoercedPaginatedCardSortedQuery.extend({
        url: z.string(),
        exact: z.string(),
      }),
      responses: { 200: GetLibrariesForAnnotationResponseSchema },
      summary: 'Get libraries for an annotation',
      description:
        'Returns users who have saved any annotation card matching a passage, including their annotation card. Matching is on the URL and the normalized exact text of the TextQuoteSelector.',
    },
    searchCards: {
      method: 'GET',
      path: paths.searchCards,
      query: CoercedPaginatedCardSortedQuery.extend({
        searchQuery: z.string(),
        urlType: UrlTypeSchema.optional(),
        cardType: z.enum(['URL', 'ANNOTATION', 'ALL']).optional(),
      }),
      responses: { 200: SearchCardsResponseSchema },
      summary: 'Search cards',
      description:
        'Full-text search across cards: URL card titles, descriptions and URLs; annotation notes, highlighted passages and URLs. Pass cardType=URL for URL-only results or cardType=ANNOTATION for annotations only; cardType=ALL (the default) blends both (URL and annotation pages fetched with parallel offset windows, so cross-type interleaving is approximate for pages beyond the first).',
    },
    cardById: {
      method: 'GET',
      path: paths.cardById,
      query: z.object({ cardId: z.string() }),
      responses: { 200: GetUrlCardViewResponseSchema },
      summary: 'Get a card by ID',
      description: 'Returns a card and its associated metadata by card ID.',
    },
    cardLibraries: {
      method: 'GET',
      path: paths.cardLibraries,
      query: z.object({ cardId: z.string() }),
      responses: { 200: GetLibrariesForCardResponseSchema },
      summary: 'Get libraries for a card',
      description:
        'Returns users who have saved a specific card to their library.',
      metadata: { internal: true } as const,
    },
    cardNote: {
      method: 'POST',
      path: paths.cardNote,
      body: UpdateNoteCardRequestSchema,
      responses: { 200: UpdateNoteCardResponseSchema },
      summary: 'Update a note added to a URL card',
      description: 'Updates the content of a note added to a URL card.',
    },
    removeFromLibrary: {
      method: 'POST',
      path: paths.removeFromLibrary,
      body: RemoveCardFromLibraryRequestSchema,
      responses: { 200: RemoveCardFromLibraryResponseSchema },
      summary: 'Remove a card from library',
      description: "Removes a card from the authenticated user's library.",
    },
    removeFromCollections: {
      method: 'POST',
      path: paths.removeFromCollections,
      body: RemoveCardFromCollectionRequestSchema,
      responses: { 200: RemoveCardFromCollectionResponseSchema },
      summary: 'Remove a card from collections',
      description: 'Removes a card from one or more collections.',
      metadata: { internal: true } as const,
    },
    cardsByUser: {
      method: 'GET',
      path: paths.cardsByUser,
      query: CoercedPaginatedCardSortedQuery.extend({
        identifier: z.string(),
        urlType: UrlTypeSchema.optional(),
        uncollected: z.coerce.boolean().optional(),
        searchText: z.string().optional(),
        cardTypes: CardTypesParamSchema,
      }),
      responses: { 200: GetCardsResponseSchema },
      summary: "List a user's cards",
      description:
        "Returns a paginated list of cards in a user's library, identified by handle or DID — URL cards, plus annotation cards when `cardTypes` includes ANNOTATION. When `searchText` is provided, results are filtered to cards whose title, description, URL, note, or highlighted passage match all whitespace-separated tokens (case-insensitive).",
    },
  },
  { strictStatusCodes: true },
);
