'use client';

import { WaffleChart } from '@mantine/charts';
import { formatCount } from '../../lib/recapText';
import classes from './Network.module.css';

interface Props {
  open: number;
  total: number;
}

/** A hundred squares, one per percent of the year's collections */
export default function OpenCollectionsWaffle(props: Props) {
  return (
    <WaffleChart
      className={classes.waffle}
      data={[
        { name: 'Open', value: props.open, color: 'var(--waffle-open)' },
        {
          name: 'Closed',
          value: props.total - props.open,
          color: 'var(--waffle-rest)',
        },
      ]}
      size={104}
      gap={3}
      cellRadius={2}
      withTooltip
      getTooltipLabel={(cell) =>
        `${formatCount(cell.value)} ${cell.name.toLowerCase()} collections`
      }
    />
  );
}
