import { Stack, Text } from '@mantine/core';
import { formatCount } from '../../lib/recapText';
import type { RecapPartProps } from '../../lib/recapView';
import classes from './Overview.module.css';

const SLOTS = Array.from({ length: 20 }, (_, index) => index + 1);

/** Each rank as a row of the top 20's places, theirs filled */
export default function Honors(props: RecapPartProps) {
  return (
    <ol className={`${classes.tray} ${classes.narrow}`}>
      {props.recap.ranks.map((rank) => (
        <li key={rank.label} className={`${classes.tile} ${classes.honor}`}>
          {/* Sized to its text, so the places wrap below instead of squeezing the label */}
          <Stack component="span" gap={0} flex="1 1 auto" miw={0}>
            <Text fw={600} c="bright" className={classes.activity}>
              {rank.activity}
            </Text>
            <Text fw={500} fz="sm" c="dimmed" className={classes.tabular}>
              {formatCount(rank.count)} {rank.unit[rank.count === 1 ? 0 : 1]}
            </Text>
          </Stack>
          <span className={classes.places} aria-label={`#${rank.rank} of 20`}>
            {SLOTS.map((place) =>
              place === rank.rank ? (
                <span key={place} className={classes.place} data-self>
                  {place}
                </span>
              ) : (
                <span key={place} className={classes.place} />
              ),
            )}
          </span>
        </li>
      ))}
    </ol>
  );
}
