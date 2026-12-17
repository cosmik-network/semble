import type { CSSProperties } from 'react';
import { Text } from '@mantine/core';
import { formatCount } from '../../lib/recapText';
import type { MonthlyRollupRow, NetworkTotals } from '../../types';
import overview from '../overview/Overview.module.css';
import { fill } from '../overview/Ledger';
import classes from './Network.module.css';
import { hueVars, type Hue } from './hues';
import MonthSpark from './MonthSpark';
import { monthIndex, partialIndex, throughLabel } from './months';
import OpenCollectionsWaffle from './OpenCollectionsWaffle';

interface Stat {
  label: string;
  value: number;
  note?: string;
  /** Its month-by-month values, drawn under the total */
  months?: number[];
  hue: Hue;
  /** Columns taken in the four- and two-column bentos */
  span?: { wide: number; narrow: number };
}

function Tile(props: {
  stat: Stat;
  className?: string;
  lead?: boolean;
  /** Which month each of the stat's values is, and which is unfinished */
  year?: { months: number[]; partial: number | null };
  /** Drawn beside the total instead of a sparkline under it */
  aside?: React.ReactNode;
}) {
  const total = (
    <div>
      <span
        className={props.lead ? overview.leadValue : overview.statValue}
        style={{ color: 'var(--chart-ink)' }}
      >
        {formatCount(props.stat.value)}
      </span>
      {props.stat.note && (
        <Text
          fw={600}
          fz={props.lead ? 'lg' : 'sm'}
          c="dimmed"
          className={classes.statNote}
        >
          {props.stat.note}
        </Text>
      )}
    </div>
  );

  return (
    <li
      className={`${overview.tile} ${overview.bentoTile} ${props.className ?? ''}`}
      style={{
        ...hueVars(props.stat.hue),
        ...(props.stat.span &&
          ({
            '--span-wide': props.stat.span.wide,
            '--span-narrow': props.stat.span.narrow,
          } as CSSProperties)),
      }}
    >
      <Text fw={600} c="dimmed">
        {props.stat.label}
      </Text>
      {props.aside ? (
        <div className={classes.split}>
          {total}
          {props.aside}
        </div>
      ) : (
        total
      )}
      {props.stat.months && props.year && (
        <MonthSpark
          values={props.stat.months}
          months={props.year.months}
          partial={props.year.partial}
          tall={props.lead}
        />
      )}
    </li>
  );
}

export default function NetworkLedger(props: {
  totals: NetworkTotals;
  through: string;
}) {
  const totals = props.totals;
  const year = {
    months: totals.monthlyRollup.map(monthIndex),
    partial: partialIndex(totals.monthlyRollup, props.through),
  };
  const months = (key: keyof Omit<MonthlyRollupRow, 'month'>) =>
    totals.monthlyRollup.map((row) => row[key]);

  // After the lead and curators who joined, in this order; a figure of 0 is
  // left out
  const stats: (Stat & { aside?: React.ReactNode })[] = [
    {
      label: 'Collections created',
      value: totals.collectionsCreated,
      hue: 'grape',
      note: `${formatCount(totals.openCollections)} open to everyone`,
      // The waffle needs the room
      span: { wide: 2, narrow: 2 },
      aside: (
        <OpenCollectionsWaffle
          open={totals.openCollections}
          total={totals.collectionsCreated}
        />
      ),
    },
    {
      label: 'Connections made',
      value: totals.connectionsCreated,
      hue: 'green',
      note: `by ${formatCount(totals.distinctConnectionCurators)} curators`,
      months: months('connections_created'),
    },
    {
      label: 'People followed',
      value: totals.peopleFollows,
      hue: 'blue',
      months: months('people_followed'),
    },
    {
      label: 'Collections followed',
      value: totals.collectionFollows,
      hue: 'grape',
      months: months('collections_followed'),
    },
  ];
  const small = stats.filter((stat) => stat.value > 0);
  const joined = totals.usersFirstLinked > 0;

  // The biggest single-column figure takes the spare room, so the last row
  // ends flush in both the four- and two-column bentos
  const cells = (columns: 'wide' | 'narrow') =>
    (columns === 'wide' ? 4 : 2) +
    (joined ? 2 : 0) +
    small.reduce((sum, stat) => sum + (stat.span?.[columns] ?? 1), 0);
  const singles = small.filter((stat) => !stat.span);
  const biggest = singles.reduce<Stat | undefined>(
    (best, stat) => (!best || stat.value > best.value ? stat : best),
    undefined,
  );
  if (biggest) {
    biggest.span = {
      wide: fill(cells('wide') - 1, 4),
      narrow: fill(cells('narrow') - 1, 2),
    };
  }

  return (
    <div className={overview.bentoWrap}>
      <ul className={`${overview.tray} ${overview.bento} ${classes.accent}`}>
        <Tile
          lead
          year={year}
          className={overview.bentoLead}
          stat={{
            label: 'Cards saved',
            value: totals.cardsSaved,
            hue: 'tangerine',
            note: `by ${formatCount(totals.distinctSavers)} curators`,
            months: months('cards_saved'),
          }}
        />
        {joined && (
          <Tile
            year={year}
            className={overview.bentoWide}
            stat={{
              label: 'Curators who joined',
              value: totals.usersFirstLinked,
              hue: 'blue',
              months: months('users_first_linked'),
            }}
          />
        )}
        {small.map(({ aside, ...stat }) => (
          <Tile key={stat.label} stat={stat} aside={aside} year={year} />
        ))}
      </ul>
      <Text fz="sm" fw={500} c="dimmed" ta="center" mt="sm">
        Bars show each month of 2026
        {year.partial !== null &&
          `, up to ${throughLabel(props.through)}; the last is still running`}
        .
      </Text>
    </div>
  );
}
