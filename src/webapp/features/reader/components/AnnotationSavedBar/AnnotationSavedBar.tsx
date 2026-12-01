'use client';

import { Button, Divider, Group, Loader, Text } from '@mantine/core';
import { useEffect, useEffectEvent, useState } from 'react';
import { BsCheck } from 'react-icons/bs';
import { FaRegNoteSticky } from 'react-icons/fa6';
import { LuUndo2 } from 'react-icons/lu';
import { BUTTON_RADIUS } from '../SelectionToolbar/SelectionToolbar';

const DISMISS_AFTER_MS = 4000;

interface Props {
  isSaved: boolean;
  isUndoing: boolean;
  onAddNote: () => void;
  onUndo: () => void;
  onDismiss: () => void;
}

export default function AnnotationSavedBar(props: Props) {
  // Hover or focus holds the bar open so it never vanishes under the pointer
  const [isHeld, setIsHeld] = useState(false);
  const dismiss = useEffectEvent(props.onDismiss);

  useEffect(() => {
    if (!props.isSaved || isHeld) return;
    const timeout = setTimeout(dismiss, DISMISS_AFTER_MS);
    return () => clearTimeout(timeout);
  }, [props.isSaved, isHeld]);

  return (
    <Group
      gap={2}
      wrap="nowrap"
      role="toolbar"
      aria-label="Annotation"
      onMouseEnter={() => setIsHeld(true)}
      onMouseLeave={() => setIsHeld(false)}
      onFocus={() => setIsHeld(true)}
      onBlur={() => setIsHeld(false)}
    >
      <Group
        gap={6}
        wrap="nowrap"
        px="sm"
        c={props.isSaved ? 'green' : 'dimmed'}
        aria-live="polite"
      >
        {props.isSaved ? (
          <BsCheck size={18} />
        ) : (
          <Loader size={12} color="gray" />
        )}
        <Text size="sm" fw={600}>
          {props.isSaved ? 'Saved' : 'Saving…'}
        </Text>
      </Group>
      <Divider orientation="vertical" my={8} mx={4} />
      <Button
        variant="subtle"
        color="gray"
        radius={BUTTON_RADIUS}
        leftSection={<FaRegNoteSticky size={14} />}
        disabled={!props.isSaved}
        onClick={props.onAddNote}
      >
        Add note
      </Button>
      <Button
        variant="subtle"
        color="gray"
        radius={BUTTON_RADIUS}
        disabled={!props.isSaved}
        leftSection={<LuUndo2 size={16} />}
        loading={props.isUndoing}
        onClick={props.onUndo}
      >
        Undo
      </Button>
    </Group>
  );
}
