import type { ReactNode } from 'react';
import { Text } from '@mantine/core';
import { LinkAnchor } from '@/components/link/MantineLink';
import classes from './Overview.module.css';

interface Props {
  rows: {
    key: string;
    href: string;
    title: string;
    meta: string;
    media: ReactNode;
    /** Sits at the row's end, after the text. */
    trailing?: ReactNode;
  }[];
  /** Lines a title may take before it is cut. */
  lines?: number;
  /** Each row on its own tile, for rows that sit straight on a tray. */
  tiles?: boolean;
}

export default function Rows(props: Props) {
  return (
    <ul className={classes.rows} data-tiles={props.tiles || undefined}>
      {props.rows.map((row) => (
        <li key={row.key}>
          <LinkAnchor
            href={row.href}
            c="inherit"
            underline="never"
            className={classes.row}
          >
            {row.media}
            <span className={classes.rowText}>
              <Text span fw={600} lh={1.35} lineClamp={props.lines ?? 1}>
                {row.title}
              </Text>
              <Text span c="dimmed" fz="sm" truncate>
                {row.meta}
              </Text>
            </span>
            {row.trailing}
          </LinkAnchor>
        </li>
      ))}
    </ul>
  );
}
