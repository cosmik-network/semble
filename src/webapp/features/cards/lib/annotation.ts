import type { AnnotationCard, AnnotationView } from '@semble/types';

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
