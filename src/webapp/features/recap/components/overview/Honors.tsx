import { Text } from '@mantine/core';
import { formatCount } from '../../lib/recapText';
import type { RecapPartProps } from '../../lib/recapView';
import classes from './Overview.module.css';

export default function Honors(props: RecapPartProps) {
  return (
    <ol className={`${classes.tray} ${classes.narrow}`}>
      {props.recap.ranks.map((rank) => (
        <li key={rank.label} className={`${classes.tile} ${classes.rankRow}`}>
          <div className={classes.rowText}>
            <Text fw={600} c="bright" className={classes.activity}>
              {rank.activity}
            </Text>
            <Text fw={500} fz="sm" c="dimmed" className={classes.rankCount}>
              {formatCount(rank.count)} {rank.unit[rank.count === 1 ? 0 : 1]}
            </Text>
          </div>
          <span className={classes.rank}>#{rank.rank}</span>
        </li>
      ))}
    </ol>
  );
}
