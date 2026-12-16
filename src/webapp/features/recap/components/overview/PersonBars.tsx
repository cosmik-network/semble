import { Avatar, Text } from '@mantine/core';
import { LinkAnchor } from '@/components/link/MantineLink';
import { getRecapName } from '../../lib/recapText';
import classes from './Overview.module.css';

interface Props {
  people: {
    profile: { id: string; handle: string; name: string; avatarUrl?: string };
    count: number;
    /** "12 cards", or just "12" when the list's title names the unit */
    label: string;
  }[];
}

/** People as rows, each count a bar against the list's top person */
export default function PersonBars(props: Props) {
  const max = Math.max(...props.people.map((person) => person.count));

  return (
    <ul className={classes.rows}>
      {props.people.map((person) => (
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
                  {person.label}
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
  );
}
