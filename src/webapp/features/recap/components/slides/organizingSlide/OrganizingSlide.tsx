import type { CSSProperties } from 'react';
import { VisuallyHidden } from '@mantine/core';
import type { RecapPartProps } from '../../../lib/recapView';
import { getOrganizingCopy, toPlainText } from '../../../lib/storyCopy';
import SlideFrame from '../slideFrame/SlideFrame';
import classes from './OrganizingSlide.module.css';

export default function OrganizingSlide(props: RecapPartProps) {
  const copy = getOrganizingCopy(props);
  const [start, collections, collectionsUnit, and, connections, unit] =
    copy.headline.map((part) => toPlainText([part]));

  // Only one kind, so it gets the page to itself
  if (!connections) return <SlideFrame cover display {...copy} />;

  return (
    <SlideFrame
      cover
      headline={
        <>
          {start}
          <span
            className={classes.columns}
            style={
              {
                // Both numbers get the size of the longer one
                '--length': Math.max(collections.length, connections.length),
              } as CSSProperties
            }
          >
            <span className={classes.column}>
              <span className={classes.number}>{collections}</span>
              <span className={classes.unit}>{collectionsUnit}</span>
            </span>
            <VisuallyHidden>{and}</VisuallyHidden>
            <span className={classes.column}>
              <span className={classes.number}>{connections}</span>
              <span className={classes.unit}>{unit}</span>
            </span>
          </span>
        </>
      }
    />
  );
}
