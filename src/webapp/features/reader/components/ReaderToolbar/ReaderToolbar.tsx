'use client';

import { useState, type ReactNode } from 'react';
import {
  ActionIcon,
  Badge,
  Button,
  Group,
  Loader,
  Paper,
  Popover,
  Text,
  Tooltip,
} from '@mantine/core';
import { TbLink, TbX } from 'react-icons/tb';
import ReaderTextSettings, {
  type ReaderSettings,
} from '../ReaderTextSettings/ReaderTextSettings';

// Concentric with the toolbar: its lg radius minus its xxs padding
export const READER_CONTROL_RADIUS =
  'calc(var(--mantine-radius-lg) - var(--mantine-spacing-xxs))';

interface Props {
  settings: ReaderSettings;
  onSettingsChange: (settings: ReaderSettings) => void;
  linkCount?: number;
  onOpenLinks: () => void;
  onClose: () => void;
  /** Rendered after the links button */
  extraControls?: ReactNode;
  showLinksOption?: boolean;
  emptyLinksLabel?: string;
}

/** The reading tools and Close, floating over the bottom of the reader */
export default function ReaderToolbar(props: Props) {
  const [textSettingsOpen, setTextSettingsOpen] = useState(false);
  const linksLoading = props.linkCount === undefined;
  const linksDisabled = !props.linkCount;

  return (
    <Group
      pos="absolute"
      bottom="var(--mantine-spacing-md)"
      left={0}
      right={0}
      justify="center"
      gap="xs"
      style={{ pointerEvents: 'none', zIndex: 1 }}
    >
      <Paper
        radius="lg"
        shadow="md"
        withBorder
        p="xxs"
        style={{ pointerEvents: 'auto' }}
      >
        <Group gap="xxs" wrap="nowrap">
          <Popover
            opened={textSettingsOpen}
            onChange={setTextSettingsOpen}
            position="top-start"
            radius="lg"
            shadow="md"
            width={300}
            withinPortal={false}
          >
            <Popover.Target>
              <Tooltip
                label="Text settings"
                withArrow
                position="top"
                disabled={textSettingsOpen}
              >
                <Button
                  variant="light"
                  color="gray"
                  size="sm"
                  radius={READER_CONTROL_RADIUS}
                  leftSection={
                    <Text component="span" fw={700}>
                      Aa
                    </Text>
                  }
                  onClick={() => setTextSettingsOpen((open) => !open)}
                  aria-label="Text settings"
                >
                  Text
                </Button>
              </Tooltip>
            </Popover.Target>
            <ReaderTextSettings
              settings={props.settings}
              onChange={props.onSettingsChange}
              showLinksOption={props.showLinksOption}
            />
          </Popover>

          <Tooltip
            label={
              props.linkCount === 0
                ? (props.emptyLinksLabel ?? 'No links found in this article')
                : 'View all links'
            }
            withArrow
            position="top"
            disabled={linksLoading}
          >
            <Button
              variant="light"
              color="gray"
              size="sm"
              radius={READER_CONTROL_RADIUS}
              data-disabled={linksDisabled}
              leftSection={<TbLink size={16} />}
              rightSection={
                linksLoading ? (
                  <Loader size={12} color="gray" />
                ) : (
                  <Badge size="xs" variant="filled" color="gray" miw={20}>
                    {props.linkCount}
                  </Badge>
                )
              }
              onClick={() => {
                if (!linksDisabled) props.onOpenLinks();
              }}
              aria-label="View all links"
            >
              Links
            </Button>
          </Tooltip>

          {props.extraControls}
        </Group>
      </Paper>

      {/* Its own island, apart from the reading tools */}
      <Paper
        radius="lg"
        shadow="md"
        withBorder
        p="xxs"
        style={{ pointerEvents: 'auto' }}
      >
        <Tooltip label="Close" withArrow position="top">
          <ActionIcon
            variant="subtle"
            color="gray"
            size={36}
            radius={READER_CONTROL_RADIUS}
            onClick={props.onClose}
            aria-label="Close reader mode"
          >
            <TbX size={18} />
          </ActionIcon>
        </Tooltip>
      </Paper>
    </Group>
  );
}
