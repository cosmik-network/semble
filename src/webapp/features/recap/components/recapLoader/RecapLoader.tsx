import { Text } from '@mantine/core';
import year from '../recapYear/RecapYear.module.css';
import classes from './RecapLoader.module.css';

/** "2026" with an empty 0 an arc runs around, where the avatar will land */
export default function RecapLoader(props: { label: string }) {
  return (
    <div role="status" className={classes.root}>
      <span className={year.year} aria-hidden>
        2
        <svg viewBox="0 0 64 76" className={classes.zero}>
          <ellipse cx="32" cy="38" rx="27" ry="33" className={classes.track} />
          <ellipse
            cx="32"
            cy="38"
            rx="27"
            ry="33"
            pathLength={100}
            className={classes.arc}
          />
        </svg>
        26
      </span>
      <Text fw={500} c="dimmed" ta="center" className={classes.label}>
        {props.label}
      </Text>
    </div>
  );
}
