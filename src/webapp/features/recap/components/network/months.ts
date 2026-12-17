import type { MonthlyRollupRow } from '../../types';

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
