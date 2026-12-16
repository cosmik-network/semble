import { describe, expect, it, vi } from 'vitest';
import type { NetworkRank } from '@/features/recap/lib/networkRanks';
import type { GetProfileResponse } from '@/api-client';
import { buildRecap } from '@/features/recap/lib/buildRecap';
import { ApiError } from '@/api-client/errors';
import { hydrateTop } from '@/features/recap/lib/hydrateTop';
import {
  getRecapBlueskyHref,
  getRecapShareUrl,
} from '@/features/recap/lib/recapLinks';
import { getStats, getSubject } from '@/features/recap/lib/recapText';
import type {
  RecapCollection,
  RecapView,
} from '@/features/recap/lib/recapView';
import {
  getArchetypeCopy,
  getCollectionsCopy,
  getCommunityCopy,
  getFirstsCopy,
  getNetworkCopy,
  getOrganizingCopy,
  getPeopleCopy,
  getSavesCopy,
  toPlainText,
} from '@/features/recap/lib/storyCopy';
import {
  getSlideIndex,
  getSlides,
  hasStory,
  isEmptyRecap,
} from '@/features/recap/lib/slides';
import type { RecapResponse } from '@/features/recap/types';

const ana = { id: 'did:plc:ana', name: 'Ana', handle: 'ana.test' };

/** An account with no activity, where every query succeeded. */
const response = (overrides: Partial<RecapResponse> = {}): RecapResponse => ({
  did: ana.id,
  errors: {},
  cardsCreated: [{ cards_created: '0' }],
  collectionsCreated: [{ collections_created: '0' }],
  connectionsCreated: [{ connections_created: '0' }],
  collectionsFollowed: [{ collections_followed: '0' }],
  usersFollowed: [{ users_followed: '0' }],
  followersGained: [{ followers_gained: '0' }],
  collectionFollowers: [{ collection_followers: '0' }],
  linksOnlyYouSaved: [{ links_only_you_saved: '0' }],
  linksFirstInteracted: [{ links_first_interacted: '0' }],
  openCollectionContributionsReceived: [
    { open_collection_contributions_received: '0' },
  ],
  topCollectionsByFollowers: [],
  topOpenCollectionsByContributions: [],
  firstLinksMostInteractions: [],
  topReferredTo: [],
  topReferredBy: [],
  topUrlOverlap: [],
  topCommonCollectionFollowers: [],
  openCollectionsContributedTo: [],
  ...overrides,
});

const view = (
  raw: RecapResponse,
  overrides: Partial<RecapView> = {},
): RecapView => ({
  ...buildRecap(raw),
  profile: ana as GetProfileResponse,
  topCollections: [],
  contributedCollections: [],
  referredTo: [],
  referredBy: [],
  overlap: [],
  network: { cardsSaved: 1, usersFirstLinked: 1 },
  ...overrides,
});

describe('buildRecap', () => {
  it('parses counts and keeps a failed query apart from zero', () => {
    const recap = buildRecap(
      response({
        cardsCreated: [{ cards_created: '42' }],
        usersFollowed: null,
        openCollectionsContributedTo: null,
        errors: { usersFollowed: 'statement timeout' },
      }),
    );
    expect(recap.totals.cardsSaved).toBe(42);
    expect(recap.totals.collectionsCreated).toBe(0);
    expect(recap.totals.peopleFollowed).toBeNull();
    expect(recap.totals.contributionsMade).toBeNull();
    expect(recap.incomplete).toBe(true);
  });

  it('leaves collections without followers out of the most-followed', () => {
    const recap = buildRecap(
      response({
        topCollectionsByFollowers: [
          { collection_id: 'a', name: 'A', follower_count: '3' },
          { collection_id: 'b', name: 'B', follower_count: '0' },
        ],
      }),
    );
    expect(recap.topCollections).toEqual([{ id: 'a', count: 3 }]);
  });

  it('gives no archetype to an account with too little activity', () => {
    expect(buildRecap(response()).archetype).toBeNull();
    const archivist = response({ cardsCreated: [{ cards_created: '20' }] });
    expect(buildRecap(archivist).archetype).toBe('ARCHIVIST');
  });

  it('gives no archetype when a query it needs failed', () => {
    const recap = buildRecap(
      response({
        cardsCreated: [{ cards_created: '500' }],
        linksFirstInteracted: null,
      }),
    );
    expect(recap.archetype).toBeNull();
  });
});

describe('getSlides', () => {
  it('keeps only the intro and outro for an empty account', () => {
    expect(getSlides(view(response()))).toEqual(['intro', 'outro']);
  });

  it('includes slides that have something to say, in order', () => {
    const recap = view(
      response({
        cardsCreated: [{ cards_created: '30' }],
        linksOnlyYouSaved: [{ links_only_you_saved: '2' }],
        firstLinksMostInteractions: [
          { url: 'https://a.test', interaction_count: '2' },
        ],
      }),
      { overlap: [{ profile: ana as GetProfileResponse, count: 3 }] },
    );
    expect(getSlides(recap)).toEqual([
      'intro',
      'saves',
      'firsts',
      'topLink',
      'overlap',
      'archetype',
      'outro',
    ]);
  });

  it('starts over when the URL names a slide this story lacks', () => {
    expect(getSlideIndex(['intro', 'saves', 'outro'], 'saves')).toBe(1);
    expect(getSlideIndex(['intro', 'outro'], 'saves')).toBe(0);
    expect(getSlideIndex(['intro', 'outro'], null)).toBe(0);
  });
});

describe('empty recaps', () => {
  it('is empty with no activity at all', () => {
    expect(isEmptyRecap(buildRecap(response()))).toBe(true);
    expect(hasStory(view(response()))).toBe(false);
  });

  it('is not empty when the only activity is follows, which have no slide', () => {
    const recap = view(response({ usersFollowed: [{ users_followed: '3' }] }));
    expect(isEmptyRecap(recap)).toBe(false);
    expect(hasStory(recap)).toBe(false);
  });

  it('is not empty when a query failed, so missing stats are not read as none', () => {
    const recap = buildRecap(
      response({ cardsCreated: null, errors: { cardsCreated: 'timeout' } }),
    );
    expect(isEmptyRecap(recap)).toBe(false);
  });

  it('has a story once a slide has something to say', () => {
    const recap = view(response({ cardsCreated: [{ cards_created: '1' }] }));
    expect(isEmptyRecap(recap)).toBe(false);
    expect(hasStory(recap)).toBe(true);
  });
});

const saved = (count: number) =>
  view(response({ cardsCreated: [{ cards_created: count }] }));

describe('story copy', () => {
  const headline = (recap: RecapView, isOwner: boolean) =>
    toPlainText(getSavesCopy({ recap, isOwner }).headline);

  it('speaks to the owner and about them to visitors', () => {
    expect(headline(saved(4475), true)).toBe('You saved 4,475 cards');
    expect(headline(saved(1), false)).toBe('Ana saved 1 card');
  });

  it('gives a weekly pace only when there is one', () => {
    const support = (count: number) =>
      getSavesCopy({ recap: saved(count), isOwner: true }).support;
    expect(support(520)).toBe('That’s about 10 a week.');
    expect(support(51)).toContain('everyone on Semble');
  });

  it('counts one and many for people', () => {
    const support = (count: number) =>
      getPeopleCopy(
        'referredBy',
        { recap: saved(1), isOwner: false },
        { profile: ana as GetProfileResponse, count },
      ).support;
    expect(support(1)).toBe('1 card this year.');
    expect(support(1200)).toBe('1,200 cards this year.');
  });

  it('leaves out the half of a pair that is zero', () => {
    const text = (collections: number, connections: number) =>
      toPlainText(
        getOrganizingCopy({
          isOwner: true,
          recap: view(
            response({
              collectionsCreated: [{ collections_created: collections }],
              connectionsCreated: [{ connections_created: connections }],
            }),
          ),
        }).headline,
      );
    expect(text(7, 1)).toBe('You made 7 collections and 1 connection');
    expect(text(1, 0)).toBe('You made 1 collection');
    expect(text(0, 12)).toBe('You made 12 connections');
  });

  it('leads firsts with the links only they saved when none came first', () => {
    const copy = (first: number, only: number) =>
      getFirstsCopy({
        isOwner: false,
        recap: view(
          response({
            linksFirstInteracted: [{ links_first_interacted: first }],
            linksOnlyYouSaved: [{ links_only_you_saved: only }],
          }),
        ),
      });
    expect(toPlainText(copy(0, 2).headline)).toBe(
      'Ana saved 2 links nobody else did',
    );
    expect(toPlainText(copy(67, 1).headline)).toBe(
      'Ana found 67 links before anyone else',
    );
    expect(copy(67, 1).support).toBe(
      'Ana also saved 1 link that nobody else did this year.',
    );
    expect(copy(67, 0).support).toBeUndefined();
  });

  it('leads community with the cards added to others’ collections', () => {
    const copy = (made: number, received: number) => {
      const recap = view(response());
      return getCommunityCopy({
        isOwner: true,
        recap: {
          ...recap,
          totals: {
            ...recap.totals,
            contributionsMade: made,
            contributionsReceived: received,
          },
        },
      });
    };
    expect(toPlainText(copy(14, 5).headline)).toBe(
      'You added 14 cards to other people’s collections',
    );
    expect(toPlainText(copy(1, 0).headline)).toBe(
      'You added 1 card to someone else’s collection',
    );
    expect(copy(14, 5).support).toBe(
      'Others added 5 cards to your collections.',
    );
    expect(copy(14, 0).support).toBeUndefined();
    expect(toPlainText(copy(0, 1).headline)).toBe(
      'Others added 1 card to your collections',
    );
  });

  it('names the top collection and the best rank', () => {
    const props = { recap: saved(1), isOwner: false };
    const top = {
      collection: { name: 'Reading list' },
      count: 1,
    } as RecapCollection;
    const collections = getCollectionsCopy(props, top);
    expect(toPlainText(collections.headline)).toBe(
      '1 person followed Ana’s top collection this year',
    );

    const rank: NetworkRank = {
      label: 'most cards saved',
      stat: 'Cards saved',
      activity: 'saving cards',
      rank: 2,
      count: 1,
      unit: ['card', 'cards'],
    };
    expect(toPlainText(getNetworkCopy(props, rank).headline)).toBe(
      'Ana was #2 on Semble for saving cards',
    );
    expect(getNetworkCopy(props, rank).support).toBe('1 card this year.');
  });

  it('puts the right article before an archetype', () => {
    const text = (archetype: 'SCOUT' | 'ARCHIVIST', isOwner: boolean) =>
      toPlainText(
        getArchetypeCopy(archetype, { recap: saved(1), isOwner }).headline,
      );
    expect(text('ARCHIVIST', true)).toBe('You’re an Archivist');
    expect(text('SCOUT', false)).toBe('Ana is a Scout');
  });
});

describe('hydrateTop', () => {
  it('skips rows that are gone and fills up from later ones', async () => {
    const resolve = vi.fn(async (id: number) => {
      if (id === 2) throw new ApiError('Not found', 404);
      return `#${id}`;
    });
    const rows = await hydrateTop([1, 2, 3, 4], resolve, 2);
    expect(rows.map((entry) => entry.item)).toEqual(['#1', '#3']);
    expect(resolve).not.toHaveBeenCalledWith(4);
  });

  it('rejects on any other failure', async () => {
    const resolve = async (id: number) => {
      if (id === 2) throw new Error('timeout');
      return `#${id}`;
    };
    await expect(hydrateTop([1, 2, 3], resolve, 2)).rejects.toThrow('timeout');
  });
});

describe('recap text and links', () => {
  it('drops failed and zero stats', () => {
    expect(
      getStats([
        [null, 'a', 'as'],
        [0, 'b', 'bs'],
        [1, 'c', 'cs'],
        [1200, 'd', 'ds'],
      ]),
    ).toEqual([
      { label: 'c', value: '1' },
      { label: 'ds', value: '1,200' },
    ]);
  });

  it('names visitors’ subject, falling back to the handle', () => {
    expect(getSubject(ana, true).possessive).toBe('Your');
    expect(getSubject(ana, false).possessive).toBe('Ana’s');
    expect(getSubject({ ...ana, name: '' }, false).name).toBe('ana.test');
  });

  it('builds the share URL and the Bluesky post', () => {
    const url = getRecapShareUrl(ana.handle, 'https://semble.so');
    expect(url).toBe('https://semble.so/semble-recap-2026/ana.test');

    const href = new URL(getRecapBlueskyHref({ url, possessive: 'My' }));
    expect(href.searchParams.get('text')).toBe(`My 2026 on Semble\n\n${url}`);
  });
});
