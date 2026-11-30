import { z } from 'zod';
import {
  PaginatedSortedParamsSchema,
  PaginationSchema,
} from '../../entities/common';
import {
  CardSearchResultViewSchema,
  CardTypeFilterSchema,
} from './searchResults';

export const GetSimilarCardsForUrlParamsSchema =
  PaginatedSortedParamsSchema.extend({
    url: z.string(),
    threshold: z.number().optional(),
    urlType: z.string().optional(),
    cardType: CardTypeFilterSchema.optional(),
  });
export type GetSimilarCardsForUrlParams = z.infer<
  typeof GetSimilarCardsForUrlParamsSchema
>;

export const GetSimilarCardsForUrlResponseSchema = z.object({
  results: z.array(CardSearchResultViewSchema),
  pagination: PaginationSchema,
});
export type GetSimilarCardsForUrlResponse = z.infer<
  typeof GetSimilarCardsForUrlResponseSchema
>;
