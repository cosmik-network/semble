import classes from './AheadPicture.module.css';

// Drawn like the app's own avatars (assets/avatars), but struggling to keep up.

/** Out of breath. */
export function PuffedFace() {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={classes.face}>
      <rect width="36" height="36" fill="#C20D90" />
      <circle cx="20" cy="24" r="21" fill="#146A7C" />
      <g transform="rotate(-6 18 18)" fill="#FFFFFF">
        <rect x="15" y="14" width="2" height="2.6" rx="1" />
        <rect x="25" y="14" width="2" height="2.6" rx="1" />
        <ellipse cx="21" cy="23.5" rx="2.4" ry="3" />
      </g>
    </svg>
  );
}

/** Not so sure about this. */
export function WobblyFace() {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={classes.face}>
      <rect width="36" height="36" fill="#FFADEA" />
      <rect
        x="5"
        y="5"
        width="42"
        height="42"
        rx="9"
        transform="rotate(5 18 18)"
        fill="#92A1C6"
      />
      <g transform="rotate(4 18 18)">
        <rect x="15" y="15" width="2" height="2.6" rx="1" fill="#000000" />
        <rect x="25" y="15" width="2" height="2.6" rx="1" fill="#000000" />
        <path
          d="M16 24.5c1.3-1.8 2.5-1.8 3.7 0s2.4 1.8 3.6 0 2.4-1.8 3.7 0"
          stroke="#000000"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
