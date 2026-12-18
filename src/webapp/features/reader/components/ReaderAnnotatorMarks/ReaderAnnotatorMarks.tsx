import { Avatar, Text, Tooltip, UnstyledButton } from '@mantine/core';
import useAnnotators from '../../lib/queries/useAnnotators';
import type { Stroke } from '../ReaderAnnotationLayer/ReaderAnnotationLayer';
import styles from './ReaderAnnotatorMarks.module.css';

export const MARKS_WIDTH = 96;

const AVATAR_SIZE = 30;
const MARK_GAP = 4;

interface MarkProps {
  stroke: Stroke;
  top: number;
  onSelect: (stroke: Stroke) => void;
  onHover: (id: string | null) => void;
}

function AnnotatorMark(props: MarkProps) {
  const { group } = props.stroke;
  const { people, more, label } = useAnnotators(group);

  if (people.length === 0) return null;

  return (
    <Tooltip label={label} multiline maw={280} withArrow>
      <UnstyledButton
        className={styles.mark}
        style={{ top: props.top }}
        aria-label={`Annotated by ${label}`}
        onClick={() => props.onSelect(props.stroke)}
        onMouseEnter={() => props.onHover(group.id)}
        onMouseLeave={() => props.onHover(null)}
      >
        <Avatar.Group spacing={8}>
          {people.map((user) => (
            <Avatar
              key={user.id}
              src={user.avatarUrl?.replace('avatar', 'avatar_thumbnail')}
              alt=""
              size={AVATAR_SIZE}
            />
          ))}
        </Avatar.Group>
        {more > 0 && (
          <Text span size="xs" fw={600} c="dimmed">
            +{more}
          </Text>
        )}
      </UnstyledButton>
    </Tooltip>
  );
}

interface Props {
  strokes: Stroke[];
  onSelect: (stroke: Stroke) => void;
  onHover: (id: string | null) => void;
}

export default function ReaderAnnotatorMarks(props: Props) {
  const marks: { stroke: Stroke; top: number }[] = [];
  for (const stroke of props.strokes) {
    const first = stroke.rects[0];
    if (!first) continue;
    const previous = marks.at(-1);
    const centered = first.top + (first.height - AVATAR_SIZE) / 2;
    // Strokes on the same line stack instead of covering each other
    const top = previous
      ? Math.max(centered, previous.top + AVATAR_SIZE + MARK_GAP)
      : centered;
    marks.push({ stroke, top });
  }

  return marks.map(({ stroke, top }) => (
    <AnnotatorMark
      key={stroke.group.id}
      stroke={stroke}
      top={top}
      onSelect={props.onSelect}
      onHover={props.onHover}
    />
  ));
}
