import type { CSSProperties } from 'react';
import { Text } from '@mantine/core';
import { ErrorBoundary } from 'react-error-boundary';
import CollectionCard from '@/features/collections/components/collectionCard/CollectionCard';
import type { RecapCollection } from '../../lib/recapView';
import classes from './StoryCollections.module.css';

interface Props {
  items: RecapCollection[];
  /** What the badge on each card says, such as "2 followers". */
  getBadge: (count: number) => string;
  /** For collections that aren't the recap's owner's. */
  showAuthor?: boolean;
}

/** The app's collection cards, up to five, with a count on each. */
export default function StoryCollections(props: Props) {
  return (
    // The story announces each slide, which here would read out every link
    <ol
      className={classes.list}
      data-count={props.items.length}
      aria-live="off"
    >
      {props.items.map((item, index) => (
        // Previews load on their own: one that fails only takes its card away
        <ErrorBoundary key={item.collection.id} fallback={null}>
          <li
            className={classes.item}
            style={{ '--index': index } as CSSProperties}
          >
            <CollectionCard
              collection={item.collection}
              showAuthor={props.showAuthor}
              hideActions
            />
            <Text component="div" className={classes.badge}>
              {props.getBadge(item.count)}
            </Text>
          </li>
        </ErrorBoundary>
      ))}
    </ol>
  );
}
