import { z } from 'zod';
import {
  PaginatedCardSortedParamsSchema,
  UrlTypeSchema,
} from '../../entities/common';
import { CardTypesParamSchema } from './listMine';

export const GetCardsParamsSchema = PaginatedCardSortedParamsSchema.extend({
  identifier: z.string(),
  urlType: UrlTypeSchema.optional(),
  uncollected: z.boolean().optional(),
  searchText: z.string().optional(),
  cardTypes: CardTypesParamSchema,
});
export type GetCardsParams = z.infer<typeof GetCardsParamsSchema>;
