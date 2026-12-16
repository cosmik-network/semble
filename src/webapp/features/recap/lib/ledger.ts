import type { RecapTotals } from './buildRecap';
import { formatCount, getSubject } from './recapText';
import type { RecapPartProps } from './recapView';

export interface LedgerStat {
  key: keyof RecapTotals;
  value: string;
  label: string;
}

export interface Ledger {
  /** Cards saved, set apart when there are any. */
  lead: { count: number; value: string; unit: string } | null;
  stats: LedgerStat[];
}

const WEEKS = 52;

export function getLedger(props: RecapPartProps): Ledger {
  const { profile, totals } = props.recap;
  const subject = getSubject(profile, props.isOwner);
  const possessive = props.isOwner ? 'your' : subject.possessive;

  const rows: [keyof RecapTotals, string, string][] = [
    ['connectionsCreated', 'connection made', 'connections made'],
    ['collectionsCreated', 'collection created', 'collections created'],
    [
      'contributionsMade',
      'card added to open collections',
      'cards added to open collections',
    ],
    ['linksFoundFirst', 'link found first', 'links found first'],
    [
      'linksOnlyYouSaved',
      `link only ${subject.object} saved`,
      `links only ${subject.object} saved`,
    ],
    ['peopleFollowed', 'person followed', 'people followed'],
    ['collectionsFollowed', 'collection followed', 'collections followed'],
    ['followersGained', 'new follower', 'new followers'],
    [
      'collectionFollowers',
      `follower of ${possessive} collections`,
      `followers of ${possessive} collections`,
    ],
    [
      'contributionsReceived',
      `card others added to ${possessive} collections`,
      `cards others added to ${possessive} collections`,
    ],
  ];

  const saved = totals.cardsSaved;

  return {
    lead: saved
      ? {
          count: saved,
          value: formatCount(saved),
          unit: saved === 1 ? 'card' : 'cards',
        }
      : null,
    stats: rows.flatMap(([key, one, many]) => {
      const count = totals[key];
      if (!count) return [];
      return [
        {
          key,
          value: formatCount(count),
          label: count === 1 ? one : many,
        },
      ];
    }),
  };
}

/** Cards a week, when there are enough to say it. */
export const getWeeklyPace = (count: number) =>
  count >= WEEKS ? formatCount(Math.round(count / WEEKS)) : null;
