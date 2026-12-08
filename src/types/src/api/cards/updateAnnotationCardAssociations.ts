import { z } from 'zod';

export const UpdateAnnotationCardAssociationsRequestSchema = z.object({
  cardId: z.string(),
  note: z
    .string()
    .optional()
    .describe(
      'Omit to leave the note unchanged; an empty or whitespace-only string clears it.',
    ),
  addToCollections: z.array(z.string()).optional(),
  removeFromCollections: z.array(z.string()).optional(),
  viaCardId: z
    .string()
    .optional()
    .describe(
      'The ID of the card that led to saving this annotation. If included, the author of the viaCard will be notified.',
    ),
});
export type UpdateAnnotationCardAssociationsRequest = z.infer<
  typeof UpdateAnnotationCardAssociationsRequestSchema
>;

export const UpdateAnnotationCardAssociationsResponseSchema = z.object({
  annotationCardId: z.string(),
  addedToCollections: z.array(z.string()),
  removedFromCollections: z.array(z.string()),
});
export type UpdateAnnotationCardAssociationsResponse = z.infer<
  typeof UpdateAnnotationCardAssociationsResponseSchema
>;
