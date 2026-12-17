import type { CSSProperties, ReactNode } from 'react';
import { Avatar, Group, Text } from '@mantine/core';
import { LinkAnchor } from '@/components/link/MantineLink';
import classes from './RankedRows.module.css';

interface Props {
  /** Defaults to underlining links on hover only. */
  underline?: 'always' | 'hover';
  /** Defaults to 32. */
  avatarSize?: number;
  rows: {
    key: string;
    /** "2", or "#2" for a place among everyone on Semble. */
    rank: string;
    name: string;
    href?: string;
    count?: string;
    /** Leave out for rows that aren't people. */
    avatarUrl?: string;
    /** Takes the avatar's place in those rows. */
    icon?: ReactNode;
  }[];
}

export default function RankedRows(props: Props) {
  return (
    <ul className={classes.root}>
      {props.rows.map((row, index) => (
        <li
          key={row.key}
          className={classes.row}
          style={{ '--index': index } as CSSProperties}
        >
          <Text span c="dimmed" className={classes.rank}>
            {row.rank}
          </Text>
          <Group gap="sm" wrap="nowrap" miw={0}>
            {row.avatarUrl && (
              <Avatar
                src={row.avatarUrl}
                alt=""
                size={props.avatarSize ?? 32}
              />
            )}
            {row.icon}
            {row.href ? (
              <LinkAnchor
                href={row.href}
                inherit
                c="inherit"
                fw={600}
                underline={props.underline ?? 'hover'}
                truncate
                flex="0 1 auto"
                miw={0}
                title={row.name}
              >
                {row.name}
              </LinkAnchor>
            ) : (
              <Text span inherit fw={600}>
                {row.name}
              </Text>
            )}
            {row.count && (
              <Text span c="dimmed" className={classes.count}>
                {row.count}
              </Text>
            )}
          </Group>
        </li>
      ))}
    </ul>
  );
}
