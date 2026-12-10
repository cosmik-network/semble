'use client';

import { Box, Group, SegmentedControl, Stack, Text } from '@mantine/core';
import type { ReactNode } from 'react';
import type {
  AnnotationGroup,
  AnnotationVisibility,
} from '../../lib/annotationGroups';
import { annotationQuote } from '@/features/cards/lib/annotation';
import { passageColor } from '../ReaderAnnotationLayer/ReaderAnnotationLayer';
import PassageRow from './PassageRow';

type Filter = 'all' | 'mine' | 'others';

// A swatch on Yours and Others doubles as the key to the strokes' colours
function Swatch(props: { isMine: boolean; children: ReactNode }) {
  return (
    <Group gap={6} wrap="nowrap" justify="center">
      <Box
        aria-hidden
        w={8}
        h={8}
        bg={passageColor(props.isMine)}
        style={{ borderRadius: 2, flex: 'none' }}
      />
      {props.children}
    </Group>
  );
}

const FILTERS: { label: ReactNode; value: Filter }[] = [
  { label: 'All', value: 'all' },
  { label: <Swatch isMine>Yours</Swatch>, value: 'mine' },
  { label: <Swatch isMine={false}>Others</Swatch>, value: 'others' },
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

const LIST_STYLE = { listStyle: 'none' } as const;

interface Props {
  /** The shown strokes' groups, in reading order */
  groups: AnnotationGroup[];
  /** Passages whose quote isn't in the article */
  unanchored: AnnotationGroup[];
  /** The article's normalized text, for quoting each passage */
  text: string;
  /** Hiding yours or other people's */
  isFiltered: boolean;
  onSelect: (groupId: string) => void;
}

/** Every annotated passage on the page, each opening its annotations */
export default function PageAnnotationList(props: Props) {
  if (props.groups.length === 0 && props.unanchored.length === 0) {
    return (
      <Text c="dimmed" size="sm" py="xs">
        {props.isFiltered
          ? 'No annotations match this filter.'
          : 'No annotations on this page yet.'}
      </Text>
    );
  }

  return (
    <Stack gap="lg">
      {props.groups.length > 0 && (
        <Stack gap="xs" component="ul" m={0} p={0} style={LIST_STYLE}>
          {props.groups.map((group) => (
            <PassageRow
              key={group.id}
              group={group}
              quote={props.text.slice(group.start, group.end)}
              onSelect={props.onSelect}
            />
          ))}
        </Stack>
      )}
      {props.unanchored.length > 0 && (
        <Stack
          gap="sm"
          pt={props.groups.length > 0 ? 'lg' : 0}
          style={
            props.groups.length > 0
              ? { borderTop: '1px solid var(--mantine-color-default-border)' }
              : undefined
          }
        >
          <Stack gap={2} px={4}>
            <Text size="sm" fw={600}>
              Not found on this page
            </Text>
            <Text size="xs" c="dimmed">
              The page may have changed since these were made.
            </Text>
          </Stack>
          <Stack gap="xs" component="ul" m={0} p={0} style={LIST_STYLE}>
            {props.unanchored.map((group) => (
              <PassageRow
                key={group.id}
                group={group}
                quote={annotationQuote(group.passages[0].view)}
                onSelect={props.onSelect}
              />
            ))}
          </Stack>
        </Stack>
      )}
    </Stack>
  );
}
