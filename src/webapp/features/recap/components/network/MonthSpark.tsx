'use client';

import { useState } from 'react';
import { formatCount } from '../../lib/recapText';
import classes from './Network.module.css';
import { MONTHS, shortMonth } from './months';

const compact = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

/**
 * A figure's year as a small bar chart, one bar a month on a baseline. The
 * busiest month is labeled with its value; pointing at another month labels
 * that one instead. A month still running is hatched.
 */
export default function MonthSpark(props: {
  values: number[];
  /** Month of each value, 0 for January */
  months: number[];
  /** Index of a month the data stops partway through */
  partial: number | null;
  tall?: boolean;
}) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(...props.values);
  const peak = props.values.indexOf(max);
  const labeled = active ?? peak;
  const count = props.values.length;
  // Near either end the label hangs inward, so it stays inside the tile
  const anchor = labeled < 2 ? 'start' : labeled > count - 3 ? 'end' : 'middle';
  const value = props.values[labeled];

  return (
    <div
      className={classes.mspark}
      data-tall={props.tall || undefined}
      aria-hidden
      onPointerLeave={(event) => {
        // A tap ends in pointerleave; keep its month showing
        if (event.pointerType === 'mouse') setActive(null);
      }}
    >
      <div className={classes.msparkBars}>
        {props.values.map((v, index) => (
          <span
            key={props.months[index]}
            className={classes.msparkSlot}
            onPointerEnter={() => setActive(index)}
            onPointerDown={() => setActive(index)}
          >
            <span
              className={classes.msparkBar}
              data-labeled={index === labeled || undefined}
              data-partial={index === props.partial || undefined}
              style={{ height: `${max > 0 ? (v / max) * 100 : 0}%` }}
            >
              {index === labeled && (
                <span className={classes.msparkLabel} data-anchor={anchor}>
                  {props.tall
                    ? `${MONTHS[props.months[index]]}${index === props.partial ? ' so far' : ''} · ${formatCount(value)}`
                    : `${shortMonth(props.months[index])} · ${compact.format(value)}`}
                </span>
              )}
            </span>
          </span>
        ))}
      </div>
      <div className={classes.msparkAxis}>
        {props.months.map((month, index) => (
          <span key={month} data-labeled={index === labeled || undefined}>
            <span className={classes.msparkLong}>{shortMonth(month)}</span>
            <span className={classes.msparkShort}>{MONTHS[month][0]}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
