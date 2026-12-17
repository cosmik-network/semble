import classes from './RecapGlow.module.css';

interface Props {
  variant?: 'card' | 'pill' | 'page';
  /** Page only: at the bottom edge instead of the top. */
  below?: boolean;
  tone?: 'violet';
}

/** Its parent must be positioned. */
export default function RecapGlow(props: Props) {
  return (
    <span
      aria-hidden
      className={classes.glow}
      data-variant={props.variant ?? 'card'}
      data-below={props.below || undefined}
      data-tone={props.tone}
    />
  );
}
