import type { Recap } from './buildRecap';
import type { RecapView } from './recapView';

export type SlideId =
  | 'intro'
  | 'saves'
  | 'organizing'
  | 'firsts'
  | 'topLink'
  | 'collections'
  | 'referredTo'
  | 'referredBy'
  | 'overlap'
  | 'community'
  | 'followers'
  | 'network'
  | 'archetype'
  | 'outro';

const some = (...totals: (number | null)[]) =>
  totals.some((total) => total !== null && total > 0);

// Order is the order of the story. A slide with nothing to say is left out.
const SLIDES: { id: SlideId; shows: (recap: RecapView) => boolean }[] = [
  { id: 'intro', shows: () => true },
  { id: 'saves', shows: ({ totals }) => some(totals.cardsSaved) },
  {
    id: 'organizing',
    shows: ({ totals }) =>
      some(totals.collectionsCreated, totals.connectionsCreated),
  },
  {
    id: 'firsts',
    shows: ({ totals }) =>
      some(totals.linksFoundFirst, totals.linksOnlyYouSaved),
  },
  { id: 'topLink', shows: (recap) => recap.firstLinks.length > 0 },
  { id: 'collections', shows: (recap) => recap.topCollections.length > 0 },
  { id: 'referredTo', shows: (recap) => recap.referredTo.length > 0 },
  { id: 'referredBy', shows: (recap) => recap.referredBy.length > 0 },
  { id: 'overlap', shows: (recap) => recap.overlap.length > 0 },
  {
    id: 'community',
    shows: ({ totals }) =>
      some(totals.contributionsMade, totals.contributionsReceived),
  },
  { id: 'followers', shows: ({ totals }) => some(totals.followersGained) },
  { id: 'network', shows: (recap) => recap.ranks.length > 0 },
  { id: 'archetype', shows: (recap) => recap.archetype !== null },
  { id: 'outro', shows: () => true },
];

export const getSlides = (recap: RecapView): SlideId[] =>
  SLIDES.filter((slide) => slide.shows(recap)).map((slide) => slide.id);

// Lives here, not in buildRecap, so client code doesn't bundle the network JSON
/** Nothing at all in 2026, as opposed to stats that failed to load. */
export const isEmptyRecap = (
  recap: Pick<Recap, 'totals' | 'ranks' | 'incomplete'>,
) =>
  !recap.incomplete &&
  recap.ranks.length === 0 &&
  Object.values(recap.totals).every((total) => !total);

/** Whether anything plays between the intro and the outro. */
export const hasStory = (recap: RecapView) =>
  getSlides(recap).some((id) => id !== 'intro' && id !== 'outro');

/** Position of the `?slide=` value, or the start if it isn't in this story. */
export const getSlideIndex = (slides: SlideId[], param: string | null) =>
  Math.max(
    0,
    slides.findIndex((id) => id === param),
  );
