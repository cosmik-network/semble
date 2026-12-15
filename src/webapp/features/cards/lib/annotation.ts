import type { AnnotationCard, AnnotationView, User } from '@semble/types';

/**
 * What annotation display/action components take: a full annotation card
 * (author, note) or a passage-level view (unique url + exact text, no card
 * owner). Both identify the same passage for saving and connecting.
 */
export type AnnotationDisplay = AnnotationCard | AnnotationView;

/** The passage an annotation quotes — its first text-quote selector */
export const annotationQuote = (annotation: AnnotationDisplay): string =>
  annotation.selectors.find((selector) => selector.type === 'TextQuoteSelector')
    ?.exact ?? '';

export interface AnnotationNote {
  id: string;
  text: string;
  // Passage views only know who wrote a note by id
  author?: User;
}

export const annotationNotes = (
  annotation: AnnotationDisplay,
): AnnotationNote[] => {
  if ('annotationCards' in annotation) {
    return annotation.annotationCards.flatMap((entry) =>
      entry.note ? [{ id: entry.cardId, text: entry.note }] : [],
    );
  }
  return annotation.note
    ? [{ id: annotation.id, text: annotation.note, author: annotation.author }]
    : [];
};
