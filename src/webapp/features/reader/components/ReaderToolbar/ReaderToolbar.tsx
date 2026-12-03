'use client';

import { useState, type ReactNode } from 'react';
import {
  ActionIcon,
  Badge,
  Box,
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
import styles from './ReaderToolbar.module.css';

export const READER_CONTROL_RADIUS = 'xl';

/** How a side panel opens and closes, so the toolbar can move in step */
export const SIDE_PANEL_TRANSITION = {
  duration: 200,
  timingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)',
};

/** Evens out the icon and badge when ReaderControlLabel hides the label */
export const READER_CONTROL_CLASSES = { section: styles.section };

/** A control's text label, dropped on narrow screens to keep one row */
export function ReaderControlLabel(props: { children: ReactNode }) {
  return (
    <Box component="span" visibleFrom="xs">
      {props.children}
    </Box>
  );
}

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
  /** Room taken on the right by a side panel, to centre over the column */
  insetRight?: number;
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
      right={props.insetRight ?? 0}
      justify="center"
      gap="xs"
      wrap="nowrap"
      style={{
        pointerEvents: 'none',
        zIndex: 1,
        transition: `right ${SIDE_PANEL_TRANSITION.duration}ms ${SIDE_PANEL_TRANSITION.timingFunction}`,
      }}
    >
      <Paper
        radius="xl"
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
                  classNames={READER_CONTROL_CLASSES}
                  leftSection={
                    <Text component="span" fw={700}>
                      Aa
                    </Text>
                  }
                  onClick={() => setTextSettingsOpen((open) => !open)}
                  aria-label="Text settings"
                >
                  <ReaderControlLabel>Text</ReaderControlLabel>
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
              classNames={READER_CONTROL_CLASSES}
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
              <ReaderControlLabel>Links</ReaderControlLabel>
            </Button>
          </Tooltip>

          {props.extraControls}
        </Group>
      </Paper>

      {/* Its own island, apart from the reading tools */}
      <Paper
        radius="xl"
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
