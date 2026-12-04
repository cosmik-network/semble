'use client';

import { Badge, Button, Loader, Tooltip } from '@mantine/core';
import { LuHighlighter } from 'react-icons/lu';
import {
  READER_CONTROL_CLASSES,
  READER_CONTROL_RADIUS,
  ReaderControlLabel,
} from '../ReaderToolbar/ReaderToolbar';

interface Props {
  /** Undefined while loading */
  count?: number;
  /** Whether the annotations panel is open */
  opened: boolean;
  onToggle: () => void;
}

/** Opens and closes the annotations panel, beside the links button */
export default function ReaderAnnotationsButton(props: Props) {
  if (props.count === 0) return null;
  const loading = props.count === undefined;
  const label = props.opened ? 'Hide annotations' : 'View all annotations';

  return (
    <Tooltip label={label} withArrow position="top" disabled={loading}>
      <Button
        variant="light"
        color="gray"
        size="sm"
        radius={READER_CONTROL_RADIUS}
        classNames={READER_CONTROL_CLASSES}
        data-disabled={loading}
        aria-label={label}
        aria-expanded={props.opened}
        leftSection={<LuHighlighter size={16} />}
        rightSection={
          loading ? (
            <Loader size={12} color="gray" />
          ) : (
            <Badge size="xs" variant="filled" color="gray" miw={20}>
              {props.count}
            </Badge>
          )
        }
        onClick={() => {
          if (!loading) props.onToggle();
        }}
      >
        <ReaderControlLabel>Annotations</ReaderControlLabel>
      </Button>
    </Tooltip>
  );
}
