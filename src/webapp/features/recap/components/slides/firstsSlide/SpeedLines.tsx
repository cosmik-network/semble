import classes from './AheadPicture.module.css';

interface Props {
  /** The owner's are orange, the chasers' are gray. */
  owner?: boolean;
}

export default function SpeedLines(props: Props) {
  return (
    <svg
      viewBox="0 0 62 70"
      className={classes.lines}
      data-owner={props.owner}
      aria-hidden
    >
      <path d="M58 16H16M58 36H0M58 56H26" />
    </svg>
  );
}
