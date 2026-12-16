'use client';

import { useState, type CSSProperties } from 'react';
import { Text, VisuallyHidden } from '@mantine/core';
import { formatCount } from '../../lib/recapText';
import type { MonthlyRollupRow } from '../../types';
import { hueVars } from './hues';
import classes from './Network.module.css';
import {
  MONTHS,
  monthIndex,
  shortMonth,
  stepMonth,
  type Metric,
} from './months';

/**
 * Small multiples on one month axis: each row is scaled to its own busiest
 * month, so their rhythms line up even though their sizes don't
 */
export default function MonthGrid(props: {
  rows: MonthlyRollupRow[];
  metrics: Metric[];
  /** Index of a month the data stops partway through */
  partial: number | null;
}) {
  const [active, setActive] = useState<number | null>(null);
  const months = props.rows.map(monthIndex);
  const count = months.length;

  return (
    <div
      className={classes.monthGrid}
      tabIndex={0}
      role="group"
      aria-label="Month by month. Use the arrow keys to read each month."
      onKeyDown={(event) => {
        const next = stepMonth(event.key, active, count);
        if (next === undefined) return;
        event.preventDefault();
        setActive(next);
      }}
      onBlur={() => setActive(null)}
      onPointerLeave={(event) => {
        // A tap ends in pointerleave; keep its month showing
        if (event.pointerType === 'mouse') setActive(null);
      }}
      style={{ '--months': count } as CSSProperties}
    >
      {props.metrics.map((metric) => {
        const values = props.rows.map((row) => row[metric.key]);
        const max = Math.max(...values);
        const peak = values.indexOf(max);
        const shown = active ?? peak;
        // Near either end the label hangs inward, so it stays on the chart
        const anchor =
          shown < 2 ? 'start' : shown > count - 3 ? 'end' : 'middle';

        return (
          <div
            key={metric.key}
            className={classes.monthRow}
            style={hueVars(metric.hue)}
          >
            <Text
              component="h3"
              fw={600}
              fz="sm"
              m={0}
              className={classes.monthName}
            >
              {metric.label}
            </Text>
            <div className={classes.monthValue}>
              <span>
                {formatCount(values.reduce((sum, value) => sum + value, 0))}
              </span>
              <Text component="span" fz="xs" fw={500} c="dimmed">
                in 2026
              </Text>
            </div>
            <div className={classes.bars} aria-hidden>
              {values.map((value, index) => (
                <span
                  key={months[index]}
                  className={classes.barSlot}
                  onPointerEnter={() => setActive(index)}
                  onPointerDown={() => setActive(index)}
                >
                  <span
                    className={classes.monthBar}
                    data-zero={value === 0 || undefined}
                    data-highlight={index === shown || undefined}
                    data-partial={index === props.partial || undefined}
                    style={{ height: `${(value / max) * 100}%` }}
                  >
                    {index === shown && (
                      <span
                        className={classes.msparkLabel}
                        data-anchor={anchor}
                      >
                        {shortMonth(months[index])}
                        {index === props.partial && ' so far'} ·{' '}
                        {formatCount(value)}
                      </span>
                    )}
                  </span>
                </span>
              ))}
            </div>
          </div>
        );
      })}

      <div className={classes.monthRow} aria-hidden>
        <div className={`${classes.bars} ${classes.axis}`}>
          {months.map((month, index) => (
            <span
              key={month}
              className={classes.monthLabel}
              data-active={index === (active ?? -1) || undefined}
            >
              <span className={classes.long}>{shortMonth(month)}</span>
              <span className={classes.short}>{MONTHS[month][0]}</span>
            </span>
          ))}
        </div>
      </div>

      <VisuallyHidden aria-live="polite">
        {active !== null &&
          `${MONTHS[months[active]]}: ${props.metrics
            .map(
              (metric) =>
                `${metric.label} ${formatCount(props.rows[active][metric.key])}`,
            )
            .join(', ')}`}
      </VisuallyHidden>
    </div>
  );
}
