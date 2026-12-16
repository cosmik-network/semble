import type { MonthlyRollupRow } from '../../types';
import type { Hue } from './hues';

export type MetricKey = keyof Omit<MonthlyRollupRow, 'month'>;

export interface Metric {
  key: MetricKey;
  label: string;
  /** What one of it is called, for readouts like "Apr: 7,476 cards" */
  unit: string;
  hue: Hue;
}

export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const monthIndex = (row: MonthlyRollupRow) =>
  Number(row.month.slice(5, 7)) - 1;

export const shortMonth = (index: number) => MONTHS[index].slice(0, 3);

/** How the busiest month compares with the rest, when that is worth saying */
export function peakNote(values: number[], months: number[]): string | null {
  const order = values
    .map((_, index) => index)
    .sort((a, b) => values[b] - values[a]);
  const [peak, second, third] = order;
  if (second === undefined || values[second] <= 0) return null;

  if (third !== undefined && values[peak] > values[second] + values[third]) {
    const [first, last] = [second, third].sort((a, b) => a - b);
    return `More than ${MONTHS[months[first]]} and ${MONTHS[months[last]]} combined`;
  }
  if (values[peak] >= 2 * values[second]) {
    return 'More than twice any other month';
  }
  return null;
}

/** Arrow keys step through the months; Home and End jump to either end */
export function stepMonth(
  key: string,
  active: number | null,
  count: number,
): number | null | undefined {
  const at = active ?? -1;
  switch (key) {
    case 'ArrowRight':
      return Math.min(count - 1, at + 1);
    case 'ArrowLeft':
      return active === null ? count - 1 : Math.max(0, at - 1);
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    case 'Escape':
      return null;
    default:
      return undefined;
  }
}

/** The row the data stops partway through, if the export fell mid-month */
export function partialIndex(rows: MonthlyRollupRow[], through: string) {
  const [year, month, day] = through.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (day >= lastDay) return null;
  const index = rows.findIndex((row) => row.month === through.slice(0, 7));
  return index === -1 ? null : index;
}

/** "December 14", for saying where the data stops */
export function throughLabel(through: string) {
  const [, month, day] = through.split('-').map(Number);
  return `${MONTHS[month - 1]} ${day}`;
}
