'use client';

import type { MonthlyRollupRow } from '../../types';
import overview from '../overview/Overview.module.css';
import MonthGrid from './MonthGrid';
import { hueVars } from './hues';
import { partialIndex, throughLabel, type Metric } from './months';
import classes from './Network.module.css';
import YearChart from './YearChart';

const METRICS: Metric[] = [
  { key: 'cards_saved', label: 'Cards saved', unit: 'cards', hue: 'tangerine' },
  {
    key: 'collections_created',
    label: 'Collections created',
    unit: 'collections',
    hue: 'grape',
  },
  {
    key: 'connections_created',
    label: 'Connections made',
    unit: 'connections',
    hue: 'green',
  },
  {
    key: 'collections_followed',
    label: 'Collections followed',
    unit: 'follows',
    hue: 'grape',
  },
  {
    key: 'people_followed',
    label: 'People followed',
    unit: 'follows',
    hue: 'blue',
  },
  {
    key: 'users_first_linked',
    label: 'Curators who joined',
    unit: 'curators',
    hue: 'blue',
  },
];

export default function MonthlyCharts(props: {
  rows: MonthlyRollupRow[];
  through: string;
}) {
  const partial = partialIndex(props.rows, props.through);
  // A figure that stayed at 0 all year has nothing to chart
  const metrics = METRICS.filter((metric) =>
    props.rows.some((row) => row[metric.key] > 0),
  );
  const [lead, ...rest] = metrics;
  if (!lead) return null;

  return (
    <ul className={`${overview.tray} ${classes.charts}`}>
      <li className={overview.tile} style={hueVars(lead.hue)}>
        <YearChart rows={props.rows} metric={lead} partial={partial} />
      </li>

      {rest.length > 0 && (
        <li className={overview.tile}>
          <MonthGrid rows={props.rows} metrics={rest} partial={partial} />
        </li>
      )}
      {partial !== null && (
        <li className={classes.chartNote}>
          Up to {throughLabel(props.through)}; the last month is still running.
        </li>
      )}
    </ul>
  );
}
