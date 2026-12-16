import { Avatar, VisuallyHidden } from '@mantine/core';
import classes from './RecapYear.module.css';

interface Props {
  avatarUrl?: string;
  className?: string;
  /** The avatar drops into the 0's place as it arrives. */
  settle?: boolean;
}

/** "2026", with the avatar standing in for the 0 when there is one. */
export default function RecapYear(props: Props) {
  return (
    <span
      className={`${classes.year} ${props.className ?? ''}`}
      data-settle={props.settle || undefined}
    >
      2
      {props.avatarUrl ? (
        <>
          <Avatar
            src={props.avatarUrl}
            alt=""
            aria-hidden
            radius={999}
            className={classes.zero}
            style={{ width: '0.64em', height: '0.76em' }}
          />
          <VisuallyHidden>0</VisuallyHidden>
        </>
      ) : (
        '0'
      )}
      26
    </span>
  );
}
