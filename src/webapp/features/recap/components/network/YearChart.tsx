'use client';

import { useId, useState } from 'react';
import { Text } from '@mantine/core';
import { useElementSize } from '@mantine/hooks';
import { formatCount } from '../../lib/recapText';
import type { MonthlyRollupRow } from '../../types';
import classes from './Network.module.css';
import {
  MONTHS,
  monthIndex,
  peakNote,
  shortMonth,
  stepMonth,
  type Metric,
} from './months';

const HEIGHT = 260;
const PAD = { top: 56, right: 16, bottom: 28, left: 16 };

/** The first of 1, 2, 2.5 or 5 times a power of ten that is at least `raw` */
function niceStep(raw: number) {
  const power = 10 ** Math.floor(Math.log10(raw));
  return ([1, 2, 2.5, 5, 10].find((m) => m * power >= raw) ?? 10) * power;
}

/** One measure across the year as bars, its busiest month called out */
export default function YearChart(props: {
  rows: MonthlyRollupRow[];
  metric: Metric;
  /** Index of a month the data stops partway through */
  partial: number | null;
}) {
  const { ref, width } = useElementSize();
  const [active, setActive] = useState<number | null>(null);

  const values = props.rows.map((row) => row[props.metric.key]);
  const months = props.rows.map(monthIndex);
  const total = values.reduce((sum, value) => sum + value, 0);
  const peak = values.indexOf(Math.max(...values));
  const note = peakNote(values, months);

  const step = niceStep(values[peak] / 3);
  const top = Math.ceil(values[peak] / step) * step;
  const ticks = Array.from({ length: top / step }, (_, i) => (i + 1) * step);

  // A band per month with a little padding, as d3.scaleBand would give
  const band = (width - PAD.left - PAD.right) / Math.max(1, values.length);
  const barWidth = band * 0.72;
  const center = (index: number) => PAD.left + band * (index + 0.5);
  const y = (value: number) =>
    PAD.top + (1 - value / top) * (HEIGHT - PAD.top - PAD.bottom);

  /** A bar from the baseline up, its top corners rounded */
  const bar = (index: number) => {
    const left = center(index) - barWidth / 2;
    const top = y(values[index]);
    const radius = Math.min(3, barWidth / 2, y(0) - top);
    return `M${left},${y(0)}V${top + radius}Q${left},${top} ${left + radius},${top}H${left + barWidth - radius}Q${left + barWidth},${top} ${left + barWidth},${top + radius}V${y(0)}Z`;
  };

  const hatch = `${useId().replace(/[^a-zA-Z0-9]/g, '')}-hatch`;
  const labeled = active ?? peak;
  // Near either end the label hangs inward, so it stays on the chart
  const anchor =
    labeled < 2 ? 'start' : labeled > values.length - 3 ? 'end' : 'middle';
  const labelX =
    anchor === 'start'
      ? center(labeled) - barWidth / 2
      : anchor === 'end'
        ? center(labeled) + barWidth / 2
        : center(labeled);

  // Too narrow to sit beside the peak, the comparison moves up into the readout
  const roomy = width >= 480;
  const unit = props.metric.unit;

  return (
    <>
      <div className={classes.chartHead}>
        <Text component="h3" fw={600} c="dimmed" fz="md" m={0}>
          {props.metric.label}
        </Text>
        <span className={classes.chartTotal}>{formatCount(total)}</span>
      </div>
      <Text fz="sm" fw={500} c="dimmed" aria-live="polite">
        {active === null
          ? `Busiest in ${MONTHS[months[peak]]}, with ${formatCount(values[peak])}${note && !roomy ? `. ${note}.` : ''}`
          : `${MONTHS[months[active]]}${active === props.partial ? ' so far' : ''}: ${formatCount(values[active])} ${unit}`}
      </Text>

      <div
        ref={ref}
        className={classes.yearChart}
        tabIndex={0}
        role="group"
        aria-label={`${props.metric.label} by month. Use the arrow keys to read each month.`}
        onKeyDown={(event) => {
          const next = stepMonth(event.key, active, values.length);
          if (next === undefined) return;
          event.preventDefault();
          setActive(next);
        }}
        onBlur={() => setActive(null)}
      >
        {width > 0 && (
          <svg width={width} height={HEIGHT} aria-hidden>
            {ticks.map((tick, index) => (
              <g key={tick}>
                <line
                  className={classes.grid}
                  x1={0}
                  x2={width}
                  y1={y(tick)}
                  y2={y(tick)}
                />
                <text className={classes.axisText} x={0} y={y(tick) - 6}>
                  {formatCount(tick)}
                  {index === ticks.length - 1 && ` ${unit}`}
                </text>
              </g>
            ))}

            <defs>
              <pattern
                id={hatch}
                width={4}
                height={4}
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <rect width={1.5} height={4} className={classes.hatchStripe} />
              </pattern>
            </defs>

            {values.map((value, index) => (
              <path
                key={months[index]}
                d={bar(index)}
                className={classes.yearBar}
                data-labeled={index === labeled || undefined}
                data-partial={index === props.partial || undefined}
                // Inline, since the stylesheet's fill would beat an SVG attribute
                style={
                  index === props.partial
                    ? { fill: `url(#${hatch})` }
                    : undefined
                }
              />
            ))}
            <line
              className={classes.baseline}
              x1={0}
              x2={width}
              y1={y(0)}
              y2={y(0)}
            />

            {months.map((month, index) => (
              <text
                key={month}
                className={classes.axisText}
                data-active={index === labeled || undefined}
                x={center(index)}
                y={HEIGHT - 8}
                textAnchor="middle"
              >
                {width < 480 ? MONTHS[month][0] : shortMonth(month)}
              </text>
            ))}

            <text
              className={classes.callout}
              x={labelX}
              y={y(values[labeled]) - 8}
              textAnchor={anchor}
            >
              {active === null && note && roomy && (
                <tspan x={labelX} dy={-18}>
                  {note}
                </tspan>
              )}
              <tspan
                className={classes.calloutLead}
                x={labelX}
                dy={active === null && note && roomy ? 18 : 0}
              >
                {MONTHS[months[labeled]]}
                {labeled === props.partial && ' so far'}:{' '}
                {formatCount(values[labeled])}
              </tspan>
            </text>

            {values.map((_, index) => (
              <rect
                key={index}
                className={classes.hit}
                x={PAD.left + band * index}
                width={band}
                height={HEIGHT}
                onPointerEnter={() => setActive(index)}
                onPointerDown={() => setActive(index)}
                onPointerLeave={(event) => {
                  // A tap ends in pointerleave; keep its month showing
                  if (event.pointerType === 'mouse') setActive(null);
                }}
              />
            ))}
          </svg>
        )}
      </div>
    </>
  );
}
