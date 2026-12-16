import type { CSSProperties } from 'react';

/** Each measure wears the color Semble gives what it counts */
export type Hue = 'tangerine' | 'grape' | 'green' | 'blue' | 'teal';

export const hueVars = (hue: Hue) =>
  ({
    '--chart-accent': `light-dark(var(--mantine-color-${hue}-6), var(--mantine-color-${hue}-5))`,
    '--chart-tint': `light-dark(var(--mantine-color-${hue}-2), var(--mantine-color-${hue}-9))`,
    '--chart-ink': `light-dark(var(--mantine-color-${hue}-7), var(--mantine-color-${hue}-4))`,
  }) as CSSProperties;
