import { z } from 'zod';
import {
  PaginatedSortedParamsSchema,
  PaginationSchema,
} from '../../entities/common';
import {
  CardSearchResultViewSchema,
  CardTypeFilterSchema,
} from './searchResults';

export const SemanticSearchParamsSchema = PaginatedSortedParamsSchema.extend({
  query: z.string(),
  threshold: z.number().optional(),
  urlType: z.string().optional(),
  identifier: z.string().optional(),
  cardType: CardTypeFilterSchema.optional(),
});
export type SemanticSearchParams = z.infer<typeof SemanticSearchParamsSchema>;

export const SemanticSearchResponseSchema = z.object({
  results: z.array(CardSearchResultViewSchema),
  pagination: PaginationSchema,
});
export type SemanticSearchResponse = z.infer<
  typeof SemanticSearchResponseSchema
>;
