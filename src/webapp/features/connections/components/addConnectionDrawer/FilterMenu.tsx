'use client';

import { Button, Menu } from '@mantine/core';
import { IoMdCheckmark } from 'react-icons/io';
import { filterButtonProps } from '@/components/filterBar/FilterBar';

export interface FilterOption<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string> {
  label: string;
  value: T;
  options: FilterOption<T>[];
  onChange: (value: T) => void;
}

// FilterSelect's pill and menu, compact for the search dropdown's footer and
// with radio items so the choice is announced as checked
export default function FilterMenu<T extends string>(props: Props<T>) {
  const current =
    props.options.find((option) => option.value === props.value) ??
    props.options[0];

  return (
    <Menu
      position="top-start"
      withinPortal={false}
      shadow="sm"
      radius="lg"
      alignItemsLabels="none"
    >
      <Menu.Target>
        <Button
          {...filterButtonProps(true)}
          data-filter-control
          // Escape here closes the search, not the drawer around it
          data-mantine-stop-propagation
          size="compact-sm"
          h={28}
          aria-label={`${props.label}: ${current.label}`}
        >
          {current.label}
        </Button>
      </Menu.Target>
      <Menu.Dropdown miw={160}>
        <Menu.Label>{props.label}</Menu.Label>
        <Menu.RadioGroup
          value={props.value}
          onChange={(value) => props.onChange(value as T)}
        >
          {props.options.map((option) => (
            <Menu.RadioItem
              key={option.value}
              value={option.value}
              closeMenuOnClick
              // The checkmark sits on the right, as in FilterSelect
              styles={{ itemIndicator: { display: 'none' } }}
              rightSection={
                option.value === props.value ? <IoMdCheckmark /> : null
              }
            >
              {option.label}
            </Menu.RadioItem>
          ))}
        </Menu.RadioGroup>
      </Menu.Dropdown>
    </Menu>
  );
}
