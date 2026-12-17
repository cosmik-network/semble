import RecapGlow from '../recapGlow/RecapGlow';
import classes from './RecapBackground.module.css';

interface Props {
  /** The glow at the page's end as well as its top. */
  glowBelow?: boolean;
}

/** The sky from the landing page. Its parent needs `isolation: isolate`. */
export default function RecapBackground(props: Props) {
  return (
    <div className={classes.root}>
      <div className={classes.day} />
      <div className={classes.night} />
      <RecapGlow variant="page" />
      {props.glowBelow && <RecapGlow variant="page" below />}
    </div>
  );
}
