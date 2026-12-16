import { sanitizeText } from '@/lib/utils/text';

const numberFormat = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 1,
});

export const formatCount = (count: number) => numberFormat.format(count);

export const getRecapName = (profile: { name: string; handle: string }) =>
  sanitizeText(profile.name).trim() || profile.handle;

/** "You saved" on your own recap, "Ana saved" on someone else's. */
export function getSubject(
  profile: { name: string; handle: string },
  isOwner: boolean,
) {
  if (isOwner) return { name: 'You', possessive: 'Your', object: 'you' };
  const name = getRecapName(profile);
  return { name, possessive: `${name}’s`, object: name };
}

export interface RecapStat {
  label: string;
  value: string;
}

/** Stat tiles for the totals worth showing: failed and zero ones are dropped. */
export const getStats = (
  totals: [count: number | null, one: string, many: string][],
): RecapStat[] =>
  totals.flatMap(([count, one, many]) =>
    count
      ? [{ label: count === 1 ? one : many, value: formatCount(count) }]
      : [],
  );
