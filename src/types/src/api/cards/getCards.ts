import { z } from 'zod';
import { PaginationSchema, CardSortingSchema } from '../../entities/common';
import { CardItemSchema } from '../../entities/card';

export const GetCardsResponseSchema = z.object({
  cards: z.array(CardItemSchema),
  pagination: PaginationSchema,
  sorting: CardSortingSchema,
});
export type GetCardsResponse = z.infer<typeof GetCardsResponseSchema>;
