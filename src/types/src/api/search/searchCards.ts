import { z } from 'zod';
import {
  PaginatedCardSortedParamsSchema,
  PaginationSchema,
  CardSortingSchema,
  UrlTypeSchema,
} from '../../entities/common';
import { CardSearchResultViewSchema } from './searchResults';

export const SearchCardsParamsSchema = PaginatedCardSortedParamsSchema.extend({
  searchQuery: z.string(),
  urlType: UrlTypeSchema.optional(),
  /** ALL (default, blended), URL, or ANNOTATION */
  cardType: z.enum(['URL', 'ANNOTATION', 'ALL']).optional(),
});
export type SearchCardsParams = z.infer<typeof SearchCardsParamsSchema>;

export const SearchCardsResponseSchema = z.object({
  results: z.array(CardSearchResultViewSchema),
  pagination: PaginationSchema,
  sorting: CardSortingSchema,
});
export type SearchCardsResponse = z.infer<typeof SearchCardsResponseSchema>;
