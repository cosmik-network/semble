import classes from './Overview.module.css';

interface Props {
  /** Between two sections, instead of from the hero into the first. */
  between?: boolean;
  /** Swings left instead of right, so a run of threads weaves. */
  mirrored?: boolean;
}

/** The landing page's dashed thread, leading from one part to the next */
export default function Thread(props: Props) {
  return (
    <svg
      className={classes.thread}
      data-between={props.between || undefined}
      data-mirrored={props.mirrored || undefined}
      viewBox="0 0 60 170"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden
    >
      {/* Half the landing page's wave, stretched to the thread's height with
          its stroke and dashes kept at the landing page's size */}
      <path
        d="M30 0 C52 39 52 131 30 170"
        stroke="#ff6400"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeDasharray="9.48 8"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
