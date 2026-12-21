'use client';

import { Avatar, Box, Group, Stack, Text, UnstyledButton } from '@mantine/core';
import type { AnnotationGroup } from '../../lib/annotationGroups';
import useAnnotators from '../../lib/queries/useAnnotators';
import { passageColor } from '../ReaderAnnotationLayer/ReaderAnnotationLayer';
import styles from './PageAnnotationList.module.css';

interface Props {
  group: AnnotationGroup;
  quote: string;
  onSelect: (groupId: string) => void;
}

/** One passage in the page's list, opening its annotations */
export default function PassageRow(props: Props) {
  const { people, label } = useAnnotators(props.group);

  return (
    <li>
      <UnstyledButton
        display="block"
        w="100%"
        p="sm"
        bd="1px solid var(--mantine-color-default-border)"
        style={{ borderRadius: 'var(--mantine-radius-lg)' }}
        className={styles.row}
        onClick={() => props.onSelect(props.group.id)}
      >
        <Stack gap={8}>
          <Group gap={8} wrap="nowrap" align="stretch">
            <Box
              aria-hidden
              w={3}
              flex="none"
              bg={passageColor(props.group.isMine)}
              style={{ borderRadius: 2 }}
            />
            <Text size="sm" c="bright" lineClamp={3}>
              {props.quote}
            </Text>
          </Group>
          <Group gap={6} wrap="nowrap" mih={28}>
            {people.length > 0 && (
              <Avatar.Group spacing={8}>
                {people.map((user) => (
                  <Avatar
                    key={user.id}
                    src={user.avatarUrl?.replace('avatar', 'avatar_thumbnail')}
                    alt=""
                    size={28}
                  />
                ))}
              </Avatar.Group>
            )}
            <Text size="xs" c="dimmed" lineClamp={1}>
              {label ||
                `${props.group.count} ${props.group.count === 1 ? 'annotation' : 'annotations'}`}
            </Text>
            {props.group.noteCount > 0 && (
              <Text size="xs" c="dimmed" flex="none">
                · {props.group.noteCount}{' '}
                {props.group.noteCount === 1 ? 'note' : 'notes'}
              </Text>
            )}
          </Group>
        </Stack>
      </UnstyledButton>
    </li>
  );
}
