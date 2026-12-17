'use client';

import {
  ActionIcon,
  Box,
  Button,
  CloseButton,
  Group,
  Menu,
  Scroller,
  TextInput,
  Tooltip,
} from '@mantine/core';
import { ReactNode, useState } from 'react';
import { BiChevronDown } from 'react-icons/bi';
import { IoMdCheckmark } from 'react-icons/io';
import { IoSearch } from 'react-icons/io5';

/** The pill every filter control uses; an active filter reads in full contrast */
export const filterButtonProps = (active: boolean) =>
  ({
    variant: 'light',
    color: 'gray',
    c: active ? 'bright' : undefined,
    radius: 'xl',
    rightSection: <BiChevronDown size={16} />,
    maw: 220,
    styles: { label: { overflow: 'hidden', textOverflow: 'ellipsis' } },
  }) as const;

interface FilterBarProps {
  children: ReactNode;
  /** Shows Clear filters at the end of the row */
  hasFilters?: boolean;
  onClearFilters?: () => void;
}

/** One scrolling row of filter pills, ending in Clear filters when any is set */
export function FilterBar(props: FilterBarProps) {
  return (
    <Box miw={0}>
      <Scroller>
        <Group gap="xs" wrap="nowrap" py={2}>
          {props.children}
          {props.hasFilters && props.onClearFilters && (
            <ClearFiltersButton onClick={props.onClearFilters} />
          )}
        </Group>
      </Scroller>
    </Box>
  );
}

export function ClearFiltersButton(props: { onClick: () => void }) {
  return (
    <Button
      variant="light"
      color="red"
      radius="xl"
      style={{ flexShrink: 0 }}
      onClick={props.onClick}
    >
      Clear filters
    </Button>
  );
}

export interface FilterOption<T> {
  value: T;
  label: string;
  icon?: ReactNode;
}

interface FilterSelectProps<T> {
  /** Names the control for assistive tech, e.g. "Sort by" */
  label: string;
  value: T;
  options: FilterOption<T>[];
  onChange: (value: T) => void;
  /** Marks the pill as narrowing the results */
  active?: boolean;
  /** Shown when the selected option has no icon of its own */
  icon?: ReactNode;
  disabled?: boolean;
  /** Why the pill is disabled, shown in a tooltip */
  disabledReason?: string;
}

/** A pill showing the current choice, opening a menu of the rest */
export function FilterSelect<T>(props: FilterSelectProps<T>) {
  const selected = props.options.find((o) => o.value === props.value);
  const name = `${props.label}: ${selected?.label ?? ''}`;
  const leftSection = selected?.icon ?? props.icon;

  // A natively disabled button gets no hover or focus, so it could never show
  // its reason. With one, the pill stays focusable, only looks disabled, and
  // drops the menu: Tooltip hands unknown props to its floating box, so inside
  // Menu.Target it would swallow the button's aria-haspopup/expanded.
  if (props.disabled && props.disabledReason) {
    return (
      <Tooltip
        label={props.disabledReason}
        events={{ hover: true, focus: true, touch: true }}
        withArrow
      >
        <Button
          {...filterButtonProps(!!props.active)}
          aria-label={`${name}, ${props.disabledReason}`}
          aria-disabled
          data-disabled
          leftSection={leftSection}
          style={{ flexShrink: 0 }}
        >
          {selected?.label}
        </Button>
      </Tooltip>
    );
  }

  return (
    <Menu shadow="sm" position="bottom-start" radius="lg">
      <Menu.Target>
        <Button
          {...filterButtonProps(!!props.active)}
          aria-label={name}
          leftSection={leftSection}
          disabled={props.disabled}
          style={{ flexShrink: 0 }}
        >
          {selected?.label}
        </Button>
      </Menu.Target>
      <Menu.Dropdown miw={180}>
        <Menu.Label>{props.label}</Menu.Label>
        {props.options.map((option) => (
          <Menu.Item
            key={String(option.value)}
            leftSection={option.icon}
            rightSection={
              option.value === props.value ? <IoMdCheckmark /> : null
            }
            onClick={() => props.onChange(option.value)}
          >
            {option.label}
          </Menu.Item>
        ))}
      </Menu.Dropdown>
    </Menu>
  );
}

interface FilterSearchRowProps {
  /** The filter bar */
  children: ReactNode;
  value: string;
  onChange: (value: string) => void;
  /** Names the field and its button, e.g. "Search cards" */
  label: string;
}

/**
 * Filters with a search button at the end. The button opens the field; on
 * phones the open field takes the whole row, beside the filters from xs up.
 */
export function FilterSearchRow(props: FilterSearchRowProps) {
  const [opened, setOpened] = useState(false);
  const expanded = opened || props.value.length > 0;

  const close = () => {
    props.onChange('');
    setOpened(false);
  };

  return (
    <Group justify="space-between" gap="xs" wrap="nowrap">
      <Box miw={0} visibleFrom={expanded ? 'xs' : undefined}>
        {props.children}
      </Box>
      {expanded ? (
        <TextInput
          autoFocus={opened}
          variant="filled"
          radius="xl"
          aria-label={props.label}
          placeholder={`${props.label}…`}
          leftSection={<IoSearch />}
          rightSection={
            <CloseButton aria-label="Clear search" onClick={close} />
          }
          value={props.value}
          onChange={(e) => props.onChange(e.currentTarget.value)}
          onBlur={() => {
            if (!props.value) setOpened(false);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') close();
          }}
          w={{ base: '100%', xs: 200 }}
          style={{ flexShrink: 0 }}
        />
      ) : (
        <Tooltip label={props.label} withArrow>
          <ActionIcon
            variant="light"
            color="gray"
            size={36}
            radius="xl"
            aria-label={props.label}
            style={{ flexShrink: 0 }}
            onClick={() => setOpened(true)}
          >
            <IoSearch size={16} />
          </ActionIcon>
        </Tooltip>
      )}
    </Group>
  );
}
