import type { CSSProperties } from 'react';
import classes from './StoryProgress.module.css';

interface Props {
  /** 0 on the opening page, before the first step. */
  current: number;
  total: number;
}

// A calm wave after the landing page's trail. In real pixels and longer than any
// screen, so it bends the same at every width.
const TRAIL = `M0 9${'c38 -6.5 67 -6.5 105 0c38 6.5 67 6.5 105 0'.repeat(20)}`;

export default function StoryProgress(props: Props) {
  return (
    <div
      className={classes.root}
      data-hidden={props.current === 0 || undefined}
      role="progressbar"
      aria-label="Story progress"
      aria-valuemin={0}
      aria-valuemax={props.total}
      aria-valuenow={props.current}
      aria-valuetext={`${props.current} of ${props.total}`}
      style={
        {
          '--segments': props.total,
          '--reached': props.current,
        } as CSSProperties
      }
    >
      <svg className={`${classes.trail} ${classes.ahead}`}>
        <path d={TRAIL} />
      </svg>
      <svg className={`${classes.trail} ${classes.walked}`}>
        <path d={TRAIL} />
      </svg>
    </div>
  );
}
