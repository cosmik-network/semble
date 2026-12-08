'use client';

import {
  Box,
  Group,
  SegmentedControl,
  Stack,
  Text,
  UnstyledButton,
} from '@mantine/core';
import type {
  AnnotationGroup,
  AnnotationVisibility,
} from '../../lib/annotationGroups';
import { passageColor } from '../ReaderAnnotationLayer/ReaderAnnotationLayer';
import styles from './PageAnnotationList.module.css';

type Filter = 'all' | 'mine' | 'others';

const FILTERS: { label: string; value: Filter }[] = [
  { label: 'All', value: 'all' },
  { label: 'Yours', value: 'mine' },
  { label: 'Others', value: 'others' },
];

const toFilter = (visibility: AnnotationVisibility): Filter =>
  visibility.mine === visibility.others
    ? 'all'
    : visibility.mine
      ? 'mine'
      : 'others';

const toVisibility = (filter: Filter): AnnotationVisibility => ({
  mine: filter !== 'others',
  others: filter !== 'mine',
});

interface FilterProps {
  visibility: AnnotationVisibility;
  onVisibilityChange: (visibility: AnnotationVisibility) => void;
}

export function AnnotationFilter(props: FilterProps) {
  return (
    <SegmentedControl
      radius="xl"
      size="sm"
      data={FILTERS}
      value={toFilter(props.visibility)}
      onChange={(value) =>
        props.onVisibilityChange(toVisibility(value as Filter))
      }
    />
  );
}

interface Props {
  /** The shown strokes' groups, in reading order */
  groups: AnnotationGroup[];
  /** The article's normalized text, for quoting each passage */
  text: string;
  /** Hiding yours or other people's */
  isFiltered: boolean;
  onSelect: (groupId: string) => void;
}

/** Every annotated passage on the page, each opening its annotations */
export default function PageAnnotationList(props: Props) {
  if (props.groups.length === 0) {
    return (
      <Text c="dimmed" size="sm" py="xs">
        {props.isFiltered
          ? 'No annotations match this filter.'
          : 'No annotations on this page yet.'}
      </Text>
    );
  }

  return (
    <Stack gap="xs" component="ul" m={0} p={0} style={{ listStyle: 'none' }}>
      {props.groups.map((group) => (
        <li key={group.id}>
          <UnstyledButton
            display="block"
            w="100%"
            p="sm"
            bd="1px solid var(--mantine-color-default-border)"
            style={{ borderRadius: 'var(--mantine-radius-lg)' }}
            className={styles.row}
            onClick={() => props.onSelect(group.id)}
          >
            <Stack gap={6}>
              <Group gap={8} wrap="nowrap" align="stretch">
                <Box
                  aria-hidden
                  w={3}
                  flex="none"
                  bg={passageColor(group.isMine)}
                  style={{ borderRadius: 2 }}
                />
                <Text size="sm" c="bright" lineClamp={3}>
                  {props.text.slice(group.start, group.end)}
                </Text>
              </Group>
              <Text size="xs" c="dimmed">
                {group.count} {group.count === 1 ? 'annotation' : 'annotations'}
                {group.isMine && ' · Including yours'}
              </Text>
            </Stack>
          </UnstyledButton>
        </li>
      ))}
    </Stack>
  );
}
