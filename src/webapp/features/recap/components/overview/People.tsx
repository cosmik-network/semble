import type { CSSProperties } from 'react';
import { Avatar, Stack, Text } from '@mantine/core';
import { LinkAnchor } from '@/components/link/MantineLink';
import { formatCount, getRecapName, getSubject } from '../../lib/recapText';
import type { RecapPartProps } from '../../lib/recapView';
import { getPeopleUnit, type PeopleSlideId } from '../../lib/storyCopy';
import classes from './Overview.module.css';

export function getPeopleLists(props: RecapPartProps) {
  const subject = getSubject(props.recap.profile, props.isOwner);
  const lists: { id: PeopleSlideId; title: string; suffix?: string }[] = [
    {
      id: 'referredTo',
      title: `Saved from ${props.isOwner ? 'your' : subject.possessive} library`,
    },
    { id: 'referredBy', title: `Libraries ${subject.object} saved from` },
    { id: 'overlap', title: 'Most similar taste', suffix: ' in common' },
  ];
  return lists.filter((list) => props.recap[list.id].length > 0);
}

export default function People(props: RecapPartProps) {
  const lists = getPeopleLists(props);
  return (
    <div
      className={`${classes.tray} ${classes.columns}`}
      style={{ '--lists': lists.length } as CSSProperties}
    >
      {lists.map((list) => {
        const people = props.recap[list.id];
        const max = Math.max(...people.map((person) => person.count));

        return (
          <Stack key={list.id} gap="xs" className={classes.tile}>
            <Text component="h3" fw={600} c="dimmed" fz="md" m={0}>
              {list.title}
            </Text>
            <ul className={classes.rows}>
              {people.map((person) => (
                <li key={person.profile.id}>
                  <LinkAnchor
                    href={`/profile/${person.profile.handle}`}
                    c="inherit"
                    underline="never"
                    className={classes.row}
                  >
                    <Avatar src={person.profile.avatarUrl} alt="" size={36} />
                    <span className={classes.barBody}>
                      <span className={classes.barHead}>
                        <Text span fw={600} c="bright" truncate>
                          {getRecapName(person.profile)}
                        </Text>
                        <Text
                          span
                          fw={500}
                          fz="sm"
                          c="dimmed"
                          className={classes.nowrap}
                        >
                          {formatCount(person.count)}{' '}
                          {getPeopleUnit(list.id, person.count)}
                          {list.suffix}
                        </Text>
                      </span>
                      <span className={classes.track}>
                        <span
                          className={classes.bar}
                          style={{ width: `${(person.count / max) * 100}%` }}
                        />
                      </span>
                    </span>
                  </LinkAnchor>
                </li>
              ))}
            </ul>
          </Stack>
        );
      })}
    </div>
  );
}
