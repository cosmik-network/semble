import { ARCHETYPES, type Archetype } from './archetypes';
import type { RecapLink } from './buildRecap';
import type { NetworkRank } from './networkRanks';
import { formatCount, getRecapName } from './recapText';
import type { RecapCollection, RecapPartProps, RecapPerson } from './recapView';

/** A sentence, with the part the slide is about marked as its focus. */
export type Sentence = (string | { focus: string })[];

const focus = (text: string) => ({ focus: text });

export const toPlainText = (sentence: Sentence) =>
  sentence
    .map((part) => (typeof part === 'string' ? part : part.focus))
    .join('');

interface SlideCopy {
  headline: Sentence;
  support?: string;
}

const WEEKS = 52;

export function getIntroCopy({ recap, isOwner }: RecapPartProps): SlideCopy {
  return {
    headline: [
      isOwner ? 'Your ' : `${getRecapName(recap.profile)}’s `,
      focus('2026'),
      ' on Semble',
    ],
  };
}

export function getSavesCopy({ recap, isOwner }: RecapPartProps): SlideCopy {
  const saved = recap.totals.cardsSaved ?? 0;
  const name = getRecapName(recap.profile);

  return {
    headline: [
      isOwner ? 'You saved ' : `${name} saved `,
      focus(formatCount(saved)),
      saved === 1 ? ' card' : ' cards',
    ],
    support:
      saved >= WEEKS
        ? `That’s about ${formatCount(Math.round(saved / WEEKS))} a week.`
        : `Together, everyone on Semble saved ${formatCount(recap.network.cardsSaved)}.`,
  };
}

export function getOrganizingCopy({
  recap,
  isOwner,
}: RecapPartProps): SlideCopy {
  const collections = recap.totals.collectionsCreated ?? 0;
  const connections = recap.totals.connectionsCreated ?? 0;
  const start = isOwner ? 'You made ' : `${getRecapName(recap.profile)} made `;

  const made: Sentence = [
    focus(formatCount(collections)),
    collections === 1 ? ' collection' : ' collections',
  ];
  const connected: Sentence = [
    focus(formatCount(connections)),
    connections === 1 ? ' connection' : ' connections',
  ];

  if (connections === 0) return { headline: [start, ...made] };
  if (collections === 0) return { headline: [start, ...connected] };
  return { headline: [start, ...made, ' and ', ...connected] };
}

export function getFirstsCopy({ recap, isOwner }: RecapPartProps): SlideCopy {
  const first = recap.totals.linksFoundFirst ?? 0;
  const only = recap.totals.linksOnlyYouSaved ?? 0;
  const name = isOwner ? 'You' : getRecapName(recap.profile);
  const onlyLinks = only === 1 ? 'link' : 'links';

  if (first === 0) {
    return {
      headline: [
        `${name} saved `,
        focus(formatCount(only)),
        ` ${onlyLinks} nobody else did`,
      ],
    };
  }

  return {
    headline: [
      `${name} saved `,
      focus(formatCount(first)),
      first === 1
        ? ' link first before anyone else'
        : ' links first before anyone else',
    ],
    support:
      only > 0
        ? `${name} also saved ${formatCount(only)} ${onlyLinks} that nobody else did this year.`
        : undefined,
  };
}

export const countPeople = (count: number) =>
  count === 1 ? '1 person' : `${formatCount(count)} people`;

/** Who found a link first, as the end of "after …" */
export const getFinder = ({ recap, isOwner }: RecapPartProps) =>
  isOwner ? 'you' : getRecapName(recap.profile);

export function getTopLinkCopy(
  { recap, isOwner }: RecapPartProps,
  top: RecapLink,
): SlideCopy {
  return {
    headline: [
      focus(countPeople(top.count)),
      ` found this after ${getFinder({ recap, isOwner })}`,
    ],
  };
}

export function getCollectionsCopy(
  { recap, isOwner }: RecapPartProps,
  top: RecapCollection,
): SlideCopy {
  const owner = isOwner ? 'your' : `${getRecapName(recap.profile)}’s`;

  return {
    headline: [
      focus(countPeople(top.count)),
      ` followed ${owner} top collection this year`,
    ],
  };
}

/** Adding to other people's collections leads, and what others added to
    yours supports it. */
export function getCommunityCopy({
  recap,
  isOwner,
}: RecapPartProps): SlideCopy {
  const made = recap.totals.contributionsMade ?? 0;
  const received = recap.totals.contributionsReceived ?? 0;
  const name = getRecapName(recap.profile);

  const receivedCards = received === 1 ? 'card' : 'cards';
  const whose = isOwner ? 'your' : `${name}’s`;

  if (made > 0) {
    return {
      headline: [
        isOwner ? 'You added ' : `${name} added `,
        focus(formatCount(made)),
        made === 1
          ? ' card to someone else’s collection'
          : ' cards to other people’s collections',
      ],
      support:
        received > 0
          ? `Others added ${formatCount(received)} ${receivedCards} to ${whose} collections.`
          : undefined,
    };
  }

  return {
    headline: [
      'Others added ',
      focus(formatCount(received)),
      ` ${receivedCards} to ${whose} collections`,
    ],
  };
}

export function getFollowersCopy({
  recap,
  isOwner,
}: RecapPartProps): SlideCopy {
  const followers = recap.totals.followersGained ?? 0;
  const name = getRecapName(recap.profile);

  return {
    headline: [
      isOwner ? 'You gained ' : `${name} gained `,
      focus(formatCount(followers)),
      followers === 1 ? ' follower' : ' followers',
    ],
    // Semble's own follows, not Bluesky's
    support: `People who followed ${isOwner ? 'you' : name} on Semble in 2026.`,
  };
}

/** "36 connections" */
const getRankCount = ({ count, unit }: NetworkRank) =>
  `${formatCount(count)} ${unit[count === 1 ? 0 : 1]}`;

export function getNetworkCopy(
  { recap, isOwner }: RecapPartProps,
  best: NetworkRank,
): SlideCopy {
  return {
    headline: [
      isOwner ? 'You were ' : `${getRecapName(recap.profile)} was `,
      focus(`#${best.rank}`),
      ` on Semble for ${best.activity}`,
    ],
    support: `${getRankCount(best)} this year.`,
  };
}

export function getOutroCopy({ recap, isOwner }: RecapPartProps): SlideCopy {
  return {
    headline: [
      isOwner ? 'That was your ' : `That was ${getRecapName(recap.profile)}’s `,
      focus('2026'),
    ],
  };
}

export type PeopleSlideId = 'referredTo' | 'referredBy' | 'overlap';

/** Copy for a people slide, whose headline is about the first person. */
export function getPeopleCopy(
  id: PeopleSlideId,
  { recap, isOwner }: RecapPartProps,
  top: RecapPerson,
): SlideCopy {
  const name = getRecapName(recap.profile);
  const person = focus(getRecapName(top.profile));
  const count = formatCount(top.count);
  const cards = top.count === 1 ? '1 card' : `${count} cards`;

  switch (id) {
    case 'referredTo':
      return {
        headline: [
          person,
          isOwner
            ? ' saved the most from your library'
            : ` saved the most from ${name}’s library`,
        ],
        support: `${cards} this year.`,
      };
    case 'referredBy':
      return {
        headline: [
          isOwner ? 'You saved the most from ' : `${name} saved the most from `,
          person,
          '’s library',
        ],
        support: `${cards} this year.`,
      };
    case 'overlap':
      return {
        headline: [
          isOwner ? 'You and ' : `${name} and `,
          person,
          ' have the most similar taste',
        ],
        support:
          top.count === 1
            ? '1 link in both libraries this year.'
            : `${count} links in both libraries this year.`,
      };
  }
}

/** What the number beside each person after the first one counts. */
export const getPeopleUnit = (id: PeopleSlideId, count: number) => {
  if (id === 'overlap') return count === 1 ? 'link' : 'links';
  return count === 1 ? 'card' : 'cards';
};

export function getArchetypeCopy(
  archetype: Archetype,
  { recap, isOwner }: RecapPartProps,
): SlideCopy {
  const details = ARCHETYPES[archetype];

  return {
    headline: [
      isOwner
        ? `You’re ${details.article} `
        : `${getRecapName(recap.profile)} is ${details.article} `,
      focus(details.label),
    ],
    support: isOwner ? details.description : details.visitorDescription,
  };
}
