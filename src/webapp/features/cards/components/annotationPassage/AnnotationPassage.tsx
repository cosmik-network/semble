import { Spoiler, Text } from '@mantine/core';
import styles from './AnnotationPassage.module.css';

// Four lines of md text, so the clamp never cuts through a line
const CLAMPED_HEIGHT = 4 * 16 * 1.55;

interface Props {
  quote: string;
  /** Clamp to this many lines with no Read more, for compact previews */
  lineClamp?: number;
  /** All of it with no Read more, where nothing can toggle it */
  full?: boolean;
  /** Text size when clamped or in full */
  size?: 'sm' | 'md';
  /** Blue for other people's, where the reader tells them from yours */
  color?: 'yellow' | 'blue';
}

export default function AnnotationPassage(props: Props) {
  if (props.lineClamp || props.full) {
    return (
      <Text size={props.size ?? 'sm'} c="bright" lineClamp={props.lineClamp}>
        <span className={styles.mark} data-color={props.color}>
          {props.quote}
        </span>
      </Text>
    );
  }

  return (
    <Spoiler
      maxHeight={CLAMPED_HEIGHT}
      showLabel="Read more"
      hideLabel="See less"
      classNames={{
        root: styles.root,
        content: styles.content,
        control: styles.control,
      }}
    >
      <Text c="bright">
        <span className={styles.mark} data-color={props.color}>
          {props.quote}
        </span>
      </Text>
    </Spoiler>
  );
}
