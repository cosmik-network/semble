'use client';

import { SegmentedControl } from '@mantine/core';
import { READER_CONTROL_RADIUS } from '@/features/reader/components/ReaderToolbar/ReaderToolbar';
import type { UserSettings } from '@/features/settings/lib/queries/useUserSettings';

type ThreadViewMode = UserSettings['threadView'];

interface Props {
  view: ThreadViewMode;
  onViewChange: (view: ThreadViewMode) => void;
}

export default function ThreadViewControls(props: Props) {
  return (
    <SegmentedControl
      size="xs"
      radius={READER_CONTROL_RADIUS}
      aria-label="Thread layout"
      value={props.view}
      onChange={(value) => props.onViewChange(value as ThreadViewMode)}
      data={[
        { value: 'list', label: 'List' },
        { value: 'tree', label: 'Tree' },
      ]}
    />
  );
}
