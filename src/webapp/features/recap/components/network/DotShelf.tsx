import type { CSSProperties, ReactNode } from 'react';
import { Text } from '@mantine/core';
import classes from './Network.module.css';

const UNITS = 100;
/** Dots side by side in a pile, so a pile's height reads like a bar */
const ACROSS = 6;

/** Whole units per value that add up to exactly 100, largest remainders first */
export function apportion(values: number[]) {
  const total = values.reduce((sum, value) => sum + value, 0);
  const exact = values.map((value) => (value / total) * UNITS);
  const units = exact.map(Math.floor);
  const left = UNITS - units.reduce((sum, unit) => sum + unit, 0);
  exact
    .map((value, index) => ({ index, rest: value - Math.floor(value) }))
    .sort((a, b) => b.rest - a.rest)
    .slice(0, left)
    .forEach(({ index }) => units[index]++);
  return units;
}

/** Columns for at most `most` across, spread so every row holds about as many */
const balanced = (count: number, most: number) =>
  Math.ceil(count / Math.ceil(count / most));

export interface ShelfPile {
  key: string;
  units: number;
  /** Drawn in gray: the rest, set against the piles that matter */
  muted?: boolean;
  /** Sits on top of the pile, like a head */
  head?: ReactNode;
  caption: ReactNode;
}

export function DotKey() {
  return (
    <Text fz="sm" fw={500} c="dimmed" className={classes.kindsKey}>
      <span className={classes.glyph} aria-hidden />
      is one card in a hundred
    </Text>
  );
}

/** Piles of dots, one per hundredth, standing on a shared shelf */
export default function DotShelf(props: { piles: ShelfPile[] }) {
  const piles = props.piles.filter((pile) => pile.units > 0);

  return (
    <ul
      className={classes.piles}
      style={
        {
          '--cols-s': balanced(piles.length, 2),
          '--cols-m': balanced(piles.length, 5),
          '--cols-l': piles.length,
        } as CSSProperties
      }
    >
      {piles.map((pile) => (
        <li
          key={pile.key}
          className={classes.pile}
          data-muted={pile.muted || undefined}
        >
          {pile.head && <span className={classes.pileHead}>{pile.head}</span>}
          <span
            className={classes.glyphs}
            style={
              { '--columns': Math.min(pile.units, ACROSS) } as CSSProperties
            }
            aria-hidden
          >
            {Array.from({ length: pile.units }, (_, index) => (
              <span key={index} className={classes.glyph} />
            ))}
          </span>
          <span className={classes.pileCaption}>
            <span className={classes.pileCount}>{pile.units}</span>
            {pile.caption}
          </span>
        </li>
      ))}
    </ul>
  );
}
