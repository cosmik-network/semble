'use client';

import { Badge, Box, Button, Loader, Menu } from '@mantine/core';
import { LuCheck, LuHighlighter } from 'react-icons/lu';
import type { AnnotationVisibility } from '../../lib/annotationGroups';
import { StrokeSwatch } from '../ReaderAnnotationLayer/ReaderAnnotationLayer';
import {
  READER_CONTROL_CLASSES,
  READER_CONTROL_RADIUS,
  ReaderControlLabel,
} from '../ReaderToolbar/ReaderToolbar';

interface Props {
  /** Undefined while loading */
  count?: number;
  visibility: AnnotationVisibility;
  onVisibilityChange: (visibility: AnnotationVisibility) => void;
}

const OPTIONS: { key: keyof AnnotationVisibility; label: string }[] = [
  { key: 'mine', label: 'Yours' },
  { key: 'others', label: "Other people's" },
];

export default function ReaderAnnotationsMenu(props: Props) {
  if (props.count === 0) return null;

  return (
    <Menu
      position="top"
      shadow="md"
      radius="lg"
      withinPortal={false}
      closeOnItemClick={false}
    >
      <Menu.Target>
        <Button
          variant="light"
          color="gray"
          size="sm"
          radius={READER_CONTROL_RADIUS}
          classNames={READER_CONTROL_CLASSES}
          aria-label="Annotations"
          leftSection={<LuHighlighter size={16} />}
          rightSection={
            props.count === undefined ? (
              <Loader size={12} color="gray" />
            ) : (
              <Badge size="xs" variant="filled" color="gray" miw={20}>
                {props.count}
              </Badge>
            )
          }
        >
          <ReaderControlLabel>Annotations</ReaderControlLabel>
        </Button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>Show</Menu.Label>
        {OPTIONS.map((option) => {
          const checked = props.visibility[option.key];
          return (
            <Menu.Item
              key={option.key}
              role="menuitemcheckbox"
              aria-checked={checked}
              leftSection={
                <Box w={16} display="flex">
                  {checked && <LuCheck size={16} />}
                </Box>
              }
              rightSection={<StrokeSwatch isMine={option.key === 'mine'} />}
              onClick={() =>
                props.onVisibilityChange({
                  ...props.visibility,
                  [option.key]: !checked,
                })
              }
            >
              {option.label}
            </Menu.Item>
          );
        })}
      </Menu.Dropdown>
    </Menu>
  );
}
