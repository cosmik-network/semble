import type { ReactNode } from 'react';
import { CONNECTION_TYPES } from '@/features/connections/const/connectionTypes';
import { formatCount } from '../../../lib/recapText';
import type { NetworkRecap } from '../../../types';
import {
  Award,
  AwardGrid,
  lead,
  loadTop,
  Name,
  onPodium,
  oneDecimal,
} from './Awards';
import type { PodiumPerson } from './Podium';
import classes from './Awards.module.css';

const STANCES = CONNECTION_TYPES.filter(
  (type) => type.value === 'SUPPORTS' || type.value === 'OPPOSES',
);

export async function loadStandouts(recap: NetworkRecap) {
  const [trend, discourse, meta, scholarly, weavers] = await Promise.all([
    loadTop(recap.topTrendSetters, (row) => row.did),
    loadTop(recap.topDiscourseMasters, (row) => row.did),
    loadTop(recap.topMetaOrganizers, (row) => row.did),
    loadTop(recap.topScholarlyCurators, (row) => row.did),
    loadTop(recap.topInterminglers, (row) => row.did),
  ]);
  return { trend, discourse, meta, scholarly, weavers };
}

export type LoadedStandouts = Awaited<ReturnType<typeof loadStandouts>>;

export const hasStandouts = (standouts: LoadedStandouts) =>
  Object.values(standouts).some((top) => top.length > 0);

export default function Standouts(props: { standouts: LoadedStandouts }) {
  const trend = props.standouts.trend.map(({ row, profile }) =>
    onPodium(
      profile,
      row.trendsetter_links,
      formatCount(row.trendsetter_links),
      `first to save ${formatCount(row.trendsetter_links)} links`,
    ),
  );
  const discourse = props.standouts.discourse.map(({ row, profile }) => ({
    ...onPodium(
      profile,
      row.total,
      formatCount(row.total),
      `${formatCount(row.supports)} supports and ${formatCount(row.opposes)} opposes`,
    ),
    split: { supports: row.supports, opposes: row.opposes },
  }));
  const meta = props.standouts.meta.map(({ row, profile }) =>
    onPodium(
      profile,
      row.collection_refs,
      formatCount(row.collection_refs),
      `saved and connected ${formatCount(row.collection_refs)} collections`,
    ),
  );
  const scholarly = props.standouts.scholarly.map(({ row, profile }) =>
    onPodium(
      profile,
      row.research_cards,
      formatCount(row.research_cards),
      `saved ${formatCount(row.research_cards)} research links`,
    ),
  );
  const weavers = props.standouts.weavers.map(({ row, profile }) =>
    onPodium(
      profile,
      row.avg_associations_per_url,
      oneDecimal.format(row.avg_associations_per_url),
      `${oneDecimal.format(row.avg_associations_per_url)} collections and connections per link`,
    ),
  );

  return (
    <AwardGrid>
      {trend.length > 0 && (
        <Award
          title="Trend setters"
          note="Links they saved before anyone else did"
          hue="tangerine"
          lede={lead(trend, (winner) => (
            <>
              {winner} got to {trend[0].value} links first
            </>
          ))}
          people={trend}
        />
      )}
      {discourse.length > 0 && (
        <Award
          title="Discourse masters"
          note="Supports and opposes connections made"
          hue="green"
          lede={<StanceLine people={discourse} />}
          legend={
            <span className={classes.legend}>
              {STANCES.map(({ value, label, icon: Icon }) => (
                <span key={value} data-stance={value.toLowerCase()}>
                  <Icon size={14} aria-hidden />
                  {label}
                </span>
              ))}
            </span>
          }
          people={discourse}
        />
      )}
      {meta.length > 0 && (
        <Award
          title="Meta-organizers"
          note="Collections they saved and connected"
          hue="teal"
          lede={lead(meta, (winner) => (
            <>
              {winner} saved and connected {meta[0].value} collections
            </>
          ))}
          people={meta}
        />
      )}
      {scholarly.length > 0 && (
        <Award
          title="Scholarly curators"
          note="Research links saved"
          hue="tangerine"
          lede={lead(scholarly, (winner) => (
            <>
              {winner} saved {scholarly[0].value} research links
            </>
          ))}
          people={scholarly}
        />
      )}
      {weavers.length > 0 && (
        <Award
          title="Context weavers"
          note="Collections and connections per link, on average"
          hue="blue"
          lede={
            <>
              <Name>{weavers[0].name}</Name> put each link in {weavers[0].value}{' '}
              collections and connections, on average.
            </>
          }
          people={weavers}
        />
      )}
    </AwardGrid>
  );
}

function StanceLine(props: {
  people: (PodiumPerson & { split: { supports: number; opposes: number } })[];
}) {
  const supports = props.people.reduce((sum, p) => sum + p.split.supports, 0);
  const opposes = props.people.reduce((sum, p) => sum + p.split.opposes, 0);
  if (opposes === 0) return 'Every one of their connections was a support.';

  const share = (p: (typeof props.people)[number]) =>
    p.split.opposes / (p.split.supports + p.split.opposes);
  const critic = props.people.reduce((best, p) =>
    share(p) > share(best) ? p : best,
  );
  const ratio = Math.round(supports / opposes);
  return (
    <>
      {ratio >= 2 && `Mostly they agreed: ${ratio} supports for every oppose. `}
      <Name>{critic.name}</Name> argued back the most.
    </>
  );
}
