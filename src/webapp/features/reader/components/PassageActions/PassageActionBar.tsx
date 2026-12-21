import {
  ActionIcon,
  Avatar,
  Button,
  Divider,
  Group,
  Text,
  Tooltip,
} from '@mantine/core';
import { FaBluesky, FaRegNoteSticky } from 'react-icons/fa6';
import { FiPlus } from 'react-icons/fi';
import { IoMdCheckmark } from 'react-icons/io';
import { LuChevronLeft, LuChevronRight } from 'react-icons/lu';
import { TbPlugConnected } from 'react-icons/tb';
import useAnnotators from '../../lib/queries/useAnnotators';
import { BUTTON_RADIUS } from '../SelectionToolbar/SelectionToolbar';

const BLUESKY_BLUE = '#0085ff';

interface SwitcherProps {
  index: number;
  total: number;
  annotatorIds: string[];
  annotatorCount: number;
  /** One of the viewer's several annotations here, told apart by its note */
  own?: { note?: string };
  onStep: (delta: number) => void;
}

/** Which of the annotations here the actions apply to, and whose it is */
export function PassageSwitcher(props: SwitcherProps) {
  const { people, label } = useAnnotators(props);
  const name = props.own ? 'You' : label;
  // Quoted, so a short note can't be mistaken for part of the count
  const note =
    props.own && (props.own.note ? `“${props.own.note}”` : 'No note');

  return (
    <Group gap="xs" wrap="nowrap" h={36}>
      <Group gap={0} wrap="nowrap" flex="none">
        <ActionIcon
          variant="subtle"
          color="gray"
          size={32}
          radius={BUTTON_RADIUS}
          aria-label="Previous annotation here"
          onClick={() => props.onStep(-1)}
        >
          <LuChevronLeft size={16} />
        </ActionIcon>
        <Text
          size="xs"
          fw={500}
          c="dimmed"
          ta="center"
          miw={36}
          style={{ fontVariantNumeric: 'tabular-nums' }}
          aria-live="polite"
        >
          {props.index + 1} of {props.total}
        </Text>
        <ActionIcon
          variant="subtle"
          color="gray"
          size={32}
          radius={BUTTON_RADIUS}
          aria-label="Next annotation here"
          onClick={() => props.onStep(1)}
        >
          <LuChevronRight size={16} />
        </ActionIcon>
      </Group>
      <Group gap={8} wrap="nowrap" flex={1} miw={0} pr="sm">
        {people.length > 0 && (
          <Avatar.Group spacing={6} flex="none">
            {people.map((user) => (
              <Avatar
                key={user.id}
                src={user.avatarUrl?.replace('avatar', 'avatar_thumbnail')}
                alt=""
                size={22}
              />
            ))}
          </Avatar.Group>
        )}
        {/* No width of its own, so a long name or note can't resize the bar */}
        <Text
          size="sm"
          c="dimmed"
          truncate
          flex={1}
          w={0}
          title={note ? `${name} ${note}` : name}
        >
          <Text span inherit fw={600} c="bright">
            {name}
          </Text>
          {note && ` ${note}`}
        </Text>
      </Group>
    </Group>
  );
}

interface Props {
  isSaved: boolean;
  isConnected: boolean;
  hasNote: boolean;
  /** Still finding out whether the viewer has a card here */
  isNotePending: boolean;
  shareHref: string;
  onSave: () => void;
  onConnect: () => void;
  onNote: () => void;
}

export default function PassageActionBar(props: Props) {
  return (
    <Group gap={2} role="toolbar" aria-label="Annotation">
      <Button
        variant="subtle"
        color="gray"
        radius={BUTTON_RADIUS}
        leftSection={
          props.isSaved ? <IoMdCheckmark size={18} /> : <FiPlus size={18} />
        }
        onClick={props.onSave}
      >
        {props.isSaved ? 'Update' : 'Save'}
      </Button>
      <Button
        variant="subtle"
        color={props.isConnected ? 'green' : 'gray'}
        radius={BUTTON_RADIUS}
        leftSection={<TbPlugConnected size={16} />}
        onClick={props.onConnect}
      >
        {props.isConnected ? 'Connected' : 'Connect'}
      </Button>
      <Button
        variant="subtle"
        color="gray"
        radius={BUTTON_RADIUS}
        leftSection={<FaRegNoteSticky size={14} />}
        disabled={props.isNotePending}
        onClick={props.onNote}
      >
        {props.hasNote ? 'Edit note' : 'Add note'}
      </Button>
      <Divider orientation="vertical" my={8} mx={4} />
      <Tooltip label="Share via Bluesky" withArrow>
        <ActionIcon
          component="a"
          href={props.shareHref}
          target="_blank"
          rel="noopener noreferrer"
          variant="subtle"
          color={BLUESKY_BLUE}
          size={36}
          radius={BUTTON_RADIUS}
          aria-label="Share via Bluesky"
        >
          <FaBluesky size={16} />
        </ActionIcon>
      </Tooltip>
    </Group>
  );
}
