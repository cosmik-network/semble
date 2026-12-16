import { isRecapNotFound } from '@/features/recap/lib/profile';
import RecapOpenGraph, {
  type Segment,
} from '@/features/openGraph/components/openGraphCard/RecapOpenGraph';
import { ARCHETYPES } from '@/features/recap/lib/archetypes';
import type { Recap } from '@/features/recap/lib/buildRecap';
import { loadRecapSummary } from '@/features/recap/lib/loadRecap.server';
import { formatCount, getRecapName } from '@/features/recap/lib/recapText';
import { isEmptyRecap } from '@/features/recap/lib/slides';

interface Props {
  params: Promise<{ handle: string }>;
}

export const alt = 'A 2026 Recap on Semble';
export const contentType = 'image/png';
export const size = {
  width: 1200,
  height: 630,
};

// The story's last slide: its facts, in the colors the app gives them
const FACTS = [
  { total: 'cardsSaved', one: 'card', many: 'cards' },
  {
    total: 'collectionsCreated',
    one: 'collection',
    many: 'collections',
    color: 'grape',
  },
  {
    total: 'connectionsCreated',
    one: 'connection',
    many: 'connections',
    color: 'green',
  },
  {
    total: 'linksFoundFirst',
    one: 'link found first',
    many: 'links found first',
    color: 'blue',
  },
] as const;

/** The outro slide's sentence, as marked and plain parts. */
function getSentence(recap: Recap): Segment[] {
  const facts = FACTS.flatMap((fact) => {
    const count = recap.totals[fact.total];
    return count ? [{ ...fact, count }] : [];
  });
  const sentence: Segment[] = [];

  facts.forEach((fact, index) => {
    if (index > 0) {
      sentence.push({ text: index === facts.length - 1 ? ' and ' : ', ' });
    }
    sentence.push({
      text: formatCount(fact.count),
      mark: 'color' in fact ? fact.color : 'ink',
    });
    sentence.push({ text: ` ${fact.count === 1 ? fact.one : fact.many}` });
  });
  if (facts.length > 0) sentence.push({ text: '. ' });

  const best = recap.ranks.at(0);
  if (recap.archetype) {
    const archetype = ARCHETYPES[recap.archetype];
    sentence.push({ text: archetype.article === 'an' ? 'An ' : 'A ' });
    sentence.push({ text: archetype.label, mark: 'ink' });
    sentence.push({ text: best ? ', and ' : '.' });
  }
  if (best) {
    sentence.push({ text: `#${best.rank}`, mark: 'ink' });
    sentence.push({ text: ` for ${best.activity}.` });
  }
  return sentence;
}

export default async function Image(props: Props) {
  const { handle } = await props.params;
  try {
    // Params stay encoded, which matters for the colons in a DID
    const summary = await loadRecapSummary(decodeURIComponent(handle));
    if (isEmptyRecap(summary.recap)) return await RecapOpenGraph({});
    return await RecapOpenGraph({
      curator: {
        name: getRecapName(summary.profile),
        avatarUrl: summary.profile.avatarUrl,
        sentence: getSentence(summary.recap),
      },
    });
  } catch (error) {
    // Unknown handles get the generic card; anything else rethrows so
    // crawlers don't cache it for a real recap
    if (isRecapNotFound(error)) return await RecapOpenGraph({});
    throw error;
  }
}
