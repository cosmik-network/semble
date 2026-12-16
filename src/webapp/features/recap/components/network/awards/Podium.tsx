'use client';

import { useState, type CSSProperties } from 'react';
import { Avatar, Text } from '@mantine/core';
import { useInViewport } from '@mantine/hooks';
import { LinkAnchor } from '@/components/link/MantineLink';
import classes from './Awards.module.css';

const TALLEST = 132;

export interface PodiumPerson {
  id: string;
  handle: string;
  name: string;
  avatarUrl?: string;
  count: number;
  value: string;
  /** Read out with the name */
  detail: string;
  split?: { supports: number; opposes: number };
}

/** Visual order 4 2 1 3 5: the winner in the middle */
const placeOf = (rank: number, count: number) => {
  const middle = Math.floor((count - 1) / 2);
  const offset = Math.ceil(rank / 2) * (rank % 2 === 1 ? -1 : 1);
  return rank === 0 ? middle : middle + offset;
};

export default function Podium(props: { people: PodiumPerson[] }) {
  const { ref, inViewport } = useInViewport();
  const [shown, setShown] = useState(false);
  if (inViewport && !shown) setShown(true);
  const max = props.people[0].count;

  return (
    <ol ref={ref} className={classes.podium} data-shown={shown || undefined}>
      {props.people.map((person, rank) => {
        const height = Math.max(6, (person.count / max) * TALLEST);
        const place = placeOf(rank, props.people.length);
        return (
          <li
            key={person.id}
            className={classes.place}
            data-winner={rank === 0 || undefined}
            style={
              {
                order: place,
                '--step': `${height}px`,
                // Last place rises first, the winner last
                '--delay': `${(props.people.length - 1 - rank) * 90}ms`,
              } as CSSProperties
            }
          >
            <LinkAnchor
              href={`/profile/${person.handle}`}
              c="inherit"
              underline="never"
              className={classes.placeLink}
              aria-label={`${rank + 1}. ${person.name}, ${person.detail}`}
            >
              <span className={classes.stage}>
                <span className={classes.riser}>
                  <span className={classes.who}>
                    <Avatar
                      src={person.avatarUrl}
                      alt=""
                      size={rank === 0 ? 52 : 40}
                      className={classes.avatar}
                    />
                    <span className={classes.medal} aria-hidden>
                      {rank + 1}
                    </span>
                  </span>
                  <span className={classes.value} aria-hidden>
                    {person.value}
                  </span>
                  <span className={classes.step} aria-hidden>
                    {person.split && (
                      <>
                        {person.split.opposes > 0 && (
                          <span
                            data-stance="opposes"
                            style={{ flexGrow: person.split.opposes }}
                          />
                        )}
                        {person.split.supports > 0 && (
                          <span
                            data-stance="supports"
                            style={{ flexGrow: person.split.supports }}
                          />
                        )}
                      </>
                    )}
                  </span>
                </span>
              </span>
              <Text
                span
                fz="xs"
                fw={600}
                c="bright"
                truncate
                className={classes.name}
              >
                {person.name}
              </Text>
            </LinkAnchor>
          </li>
        );
      })}
    </ol>
  );
}
