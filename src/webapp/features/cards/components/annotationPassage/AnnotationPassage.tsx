import { Spoiler, Text } from '@mantine/core';
import styles from './AnnotationPassage.module.css';

// Four lines of md text, so the clamp never cuts through a line
const CLAMPED_HEIGHT = 4 * 16 * 1.55;

interface Props {
  quote: string;
}

export default function AnnotationPassage(props: Props) {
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
        <span className={styles.mark}>{props.quote}</span>
      </Text>
    </Spoiler>
  );
}
