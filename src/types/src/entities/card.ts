import { z } from 'zod';
import { UserSchema } from './user';
import { UrlMetadataSchema } from './url';
import { CollectionSchema } from './collection';

// W3C Web Annotation text quote selector — identifies a passage by quoting
// it, with optional surrounding context for disambiguation
export const TextQuoteSelectorSchema = z.object({
  type: z.literal('TextQuoteSelector'),
  exact: z.string().min(1),
  prefix: z.string().optional(),
  suffix: z.string().optional(),
});
export type TextQuoteSelector = z.infer<typeof TextQuoteSelectorSchema>;

export const UrlCardSchema = z.object({
  id: z.string(),
  type: z.literal('URL'),
  url: z.string(),
  uri: z.string().optional(),
  cardContent: UrlMetadataSchema,
  // Entity-level: distinct users with any URL card for this URL (same value
  // as urlLibraryCount, which it supersedes)
  libraryCount: z.number(),
  urlLibraryCount: z.number(),
  urlInLibrary: z.boolean().optional(),
  urlConnectionCount: z.number().optional(),
  urlIsConnected: z.boolean().optional(),
  // Entity-level: connections with this URL as an endpoint (same value as
  // urlConnectionCount, which it supersedes)
  connectionCount: z.number().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  author: UserSchema,
  note: z
    .object({
      id: z.string(),
      text: z.string(),
    })
    .optional(),
});
export type UrlCard = z.infer<typeof UrlCardSchema>;

export const UrlCardWithCollectionsSchema = UrlCardSchema.extend({
  collections: z.array(CollectionSchema),
});
export type UrlCardWithCollections = z.infer<
  typeof UrlCardWithCollectionsSchema
>;

export const UrlCardWithLibrariesSchema = UrlCardSchema.extend({
  libraries: z.array(UserSchema),
});
export type UrlCardWithLibraries = z.infer<typeof UrlCardWithLibrariesSchema>;

export const UrlCardWithCollectionsAndLibrariesSchema = UrlCardSchema.extend({
  collections: z.array(CollectionSchema),
  libraries: z.array(UserSchema),
});
export type UrlCardWithCollectionsAndLibraries = z.infer<
  typeof UrlCardWithCollectionsAndLibrariesSchema
>;

// An annotation card — a passage (text quote selector) on a URL with an
// optional note. Anchors to the URL; no parent card.
export const AnnotationCardSchema = z.object({
  id: z.string(),
  type: z.literal('ANNOTATION'),
  url: z.string(),
  // The passage's stable content ID — the /annotation/{cid} route key
  cid: z.string(),
  uri: z.string().optional(),
  // Entity-level: distinct users with any annotation card matching this
  // passage (url + normalized exact text)
  libraryCount: z.number(),
  // Connections where any passage-matching annotation card is an endpoint
  connectionCount: z.number().optional(),
  selectors: z.array(TextQuoteSelectorSchema),
  note: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  author: UserSchema,
});
export type AnnotationCard = z.infer<typeof AnnotationCardSchema>;

// One user's card on a passage — no profile data inline. The full per-passage
// lists stay on the notes/libraries endpoints.
export const AnnotationCardEntrySchema = z.object({
  cardId: z.string(),
  userId: z.string(),
  // The user's published annotation record (at.margin.note in production),
  // when published
  uri: z.string().optional(),
  note: z.string().optional(),
  createdAt: z.string(),
});
export type AnnotationCardEntry = z.infer<typeof AnnotationCardEntrySchema>;

// A passage-level annotation view — one entry per unique annotation (url +
// normalized exact text), not per card. Who saved the passage and any notes
// they added live on `annotationCards`, a capped notes-first preview;
// libraryCount stays the true total across all matching cards.
export const AnnotationViewSchema = z.object({
  // The representative (most recently updated) card matching the passage —
  // an identity for keys and links, not a claim about the passage's owner
  id: z.string(),
  url: z.string(),
  // The passage's stable content ID — the /annotation/{cid} route key
  cid: z.string(),
  selectors: z.array(TextQuoteSelectorSchema),
  // Entity-level: distinct users with any annotation card matching this
  // passage (url + normalized exact text)
  libraryCount: z.number(),
  // Connections where any passage-matching annotation card is an endpoint
  connectionCount: z.number().optional(),
  // The earliest card saved on the passage
  createdAt: z.string(),
  // The passage's most recent card activity
  updatedAt: z.string(),
  // The passage's cards — a capped preview, notes first
  annotationCards: z.array(AnnotationCardEntrySchema),
});
export type AnnotationView = z.infer<typeof AnnotationViewSchema>;

// Discriminated union of card types returned by card list endpoints. The
// `type` literal narrows: consumers expecting a URL card get compile-time
// safety on URL-specific fields (cardContent, urlLibraryCount, ...) after
// checking `card.type === 'URL'`.
export const CardItemSchema = z.discriminatedUnion('type', [
  UrlCardSchema,
  AnnotationCardSchema,
]);
export type CardItem = z.infer<typeof CardItemSchema>;

export const isUrlCard = (card: CardItem): card is UrlCard =>
  card.type === 'URL';
export const isAnnotationCard = (card: CardItem): card is AnnotationCard =>
  card.type === 'ANNOTATION';
