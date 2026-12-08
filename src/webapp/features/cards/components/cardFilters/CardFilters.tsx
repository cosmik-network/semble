'use client';

import { LuHighlighter, LuLayers, LuLink } from 'react-icons/lu';
import { Group, Button, Popover } from '@mantine/core';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  createContext,
  use,
  createElement,
  useCallback,
  useState,
  ReactNode,
  useOptimistic,
  useTransition,
} from 'react';
import { upperFirst } from '@mantine/hooks';
import { CardSortField, UrlType } from '@semble/types';
import { getUrlTypeIcon } from '@/lib/utils/icon';
import { MdSort } from 'react-icons/md';
import { BiCollection } from 'react-icons/bi';
import { BsGrid, BsListUl } from 'react-icons/bs';
import { CiGrid2H } from 'react-icons/ci';
import { useSettings } from '@/providers/settings';
import {
  FilterBar,
  FilterOption,
  FilterSelect,
  filterButtonProps,
} from '@/components/filterBar/FilterBar';
import { FaAsterisk } from 'react-icons/fa';

type CardType = 'URL' | 'ANNOTATION';

/** Every filter these controls can express. All fields optional = "no filter". */
export interface CardFilterState {
  sort?: CardSortField;
  type?: UrlType;
  cardType?: CardType;
  uncollected?: boolean;
}

/**
 * URL param names used by the uncontrolled mode. Deliberately unprefixed —
 * several containers read these bare names straight off useSearchParams.
 */
const PARAMS = {
  sort: 'sort',
  type: 'type',
  cardType: 'cardType',
  uncollected: 'uncollected',
} as const;

function parseCardType(value: string | null): CardType | undefined {
  return value === 'URL' || value === 'ANNOTATION' ? value : undefined;
}

// context
interface FilterContextValue {
  value: CardFilterState;
  setValue: (patch: Partial<CardFilterState>) => void;
}

const FilterContext = createContext<FilterContextValue | null>(null);

const useFilterContext = () => {
  const ctx = use(FilterContext);
  if (!ctx)
    throw new Error('CardFilter components must be wrapped in CardFiltersRoot');
  return ctx;
};

/** The active sort field, shared so every member agrees on the default. */
function resolveSortField(value: CardFilterState): CardSortField {
  return value.sort ?? CardSortField.UPDATED_AT;
}

// root
interface RootProps {
  children: ReactNode;
  /** Pass both to drive the filters from local state instead of the URL. */
  value?: CardFilterState;
  onChange?: (next: CardFilterState) => void;
}

function FiltersShell(props: { children: ReactNode }) {
  const ctx = useFilterContext();
  const hasFilters = !!(
    ctx.value.type ||
    ctx.value.cardType ||
    ctx.value.uncollected
  );

  return (
    <FilterBar
      hasFilters={hasFilters}
      onClearFilters={() =>
        ctx.setValue({
          type: undefined,
          cardType: undefined,
          uncollected: undefined,
        })
      }
    >
      {props.children}
    </FilterBar>
  );
}

/**
 * Controlled: the caller owns the state, so there's no router involved and no
 * need for useOptimistic — a useState update already paints immediately.
 */
function ControlledRoot(
  props: RootProps & {
    value: CardFilterState;
    onChange: (next: CardFilterState) => void;
  },
) {
  const { value, onChange } = props;

  const setValue = useCallback(
    (patch: Partial<CardFilterState>) => onChange({ ...value, ...patch }),
    [value, onChange],
  );

  return (
    <FilterContext value={{ value, setValue }}>
      <FiltersShell>{props.children}</FiltersShell>
    </FilterContext>
  );
}

/** Uncontrolled: filters live in the URL, as they always have. */
function UrlRoot(props: RootProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [, startTransition] = useTransition();

  const valueFromUrl: CardFilterState = {
    sort: (searchParams.get(PARAMS.sort) as CardSortField) ?? undefined,
    type: (searchParams.get(PARAMS.type) as UrlType) ?? undefined,
    cardType: parseCardType(searchParams.get(PARAMS.cardType)),
    uncollected: searchParams.get(PARAMS.uncollected) === 'true',
  };

  const [value, setOptimisticValue] =
    useOptimistic<CardFilterState>(valueFromUrl);

  const setValue = (patch: Partial<CardFilterState>) => {
    const next = { ...value, ...patch };

    startTransition(() => {
      setOptimisticValue(next);

      const params = new URLSearchParams(searchParams.toString());

      if (next.sort) params.set(PARAMS.sort, next.sort);
      else params.delete(PARAMS.sort);

      if (next.type) params.set(PARAMS.type, next.type);
      else params.delete(PARAMS.type);

      if (next.cardType) params.set(PARAMS.cardType, next.cardType);
      else params.delete(PARAMS.cardType);

      if (next.uncollected) params.set(PARAMS.uncollected, 'true');
      else params.delete(PARAMS.uncollected);

      router.replace(`?${params.toString()}`, { scroll: false });
    });
  };

  return (
    <FilterContext value={{ value, setValue }}>
      <FiltersShell>{props.children}</FiltersShell>
    </FilterContext>
  );
}

export function CardFiltersRoot(props: RootProps) {
  // Branching on the presence of value/onChange keeps useSearchParams out of
  // the tree entirely for controlled callers, so they don't need a Suspense
  // boundary. The mode is fixed per call site, so hook order stays stable.
  if (props.value && props.onChange) {
    return (
      <ControlledRoot
        {...props}
        value={props.value}
        onChange={props.onChange}
      />
    );
  }

  return <UrlRoot {...props} />;
}

// sort select
const SORT_OPTIONS: FilterOption<CardSortField>[] = [
  { value: CardSortField.UPDATED_AT, label: 'Newest' },
  { value: CardSortField.CREATED_AT, label: 'Oldest' },
  { value: CardSortField.LIBRARY_COUNT, label: 'Most popular' },
];

export function CardFiltersSortSelect() {
  const ctx = useFilterContext();

  return (
    <FilterSelect
      label="Sort by"
      icon={<MdSort size={16} />}
      value={resolveSortField(ctx.value)}
      options={SORT_OPTIONS}
      onChange={(sort) => ctx.setValue({ sort })}
    />
  );
}

// card type select
const CARD_TYPE_OPTIONS: FilterOption<CardType | 'ALL'>[] = [
  { value: 'ALL', label: 'All cards', icon: <LuLayers /> },
  { value: 'URL', label: 'Links', icon: <LuLink /> },
  { value: 'ANNOTATION', label: 'Annotations', icon: <LuHighlighter /> },
];

export function CardFiltersCardTypeSelect() {
  const ctx = useFilterContext();

  return (
    <FilterSelect<CardType | 'ALL'>
      label="Card type"
      active={!!ctx.value.cardType}
      value={ctx.value.cardType ?? 'ALL'}
      options={CARD_TYPE_OPTIONS}
      onChange={(next) =>
        ctx.setValue({ cardType: next === 'ALL' ? undefined : next })
      }
    />
  );
}

// type filter
interface TypeFilterProps {
  /** For lists that can't filter annotations by URL type */
  disabledForAnnotations?: boolean;
}

export function CardFiltersTypeFilter(props: TypeFilterProps) {
  const ctx = useFilterContext();
  const [opened, setOpened] = useState(false);
  const disabled =
    !!props.disabledForAnnotations && ctx.value.cardType === 'ANNOTATION';

  // The list ignores the URL type while disabled, so the pill reads All types
  const active = disabled ? null : (ctx.value.type ?? null);

  const onChange = (type?: UrlType) => {
    ctx.setValue({ type });
    setOpened(false);
  };

  // Built as an element, not a capitalised component variable: getUrlTypeIcon
  // only ever returns module-level icons, but rendering the result as <Icon />
  // reads to the linter as a component defined during render.
  const selectedIcon = createElement(
    active === null ? FaAsterisk : getUrlTypeIcon(active),
  );

  return (
    <Popover
      opened={opened}
      onChange={setOpened}
      position="bottom-start"
      shadow="sm"
    >
      <Popover.Target>
        <Button
          {...filterButtonProps(active !== null)}
          leftSection={selectedIcon}
          style={{ flexShrink: 0 }}
          disabled={disabled}
          onClick={() => setOpened((o) => !o)}
        >
          {active ? upperFirst(active) : 'All types'}
        </Button>
      </Popover.Target>

      <Popover.Dropdown maw={300} p={'xs'}>
        <Group gap={6}>
          <Button
            size="xs"
            color="lime"
            variant={active === null ? 'filled' : 'light'}
            leftSection={<FaAsterisk />}
            onClick={() => onChange()}
          >
            All types
          </Button>

          {Object.values(UrlType).map((type) => {
            const Icon = getUrlTypeIcon(type);

            return (
              <Button
                key={type}
                size="xs"
                color="lime"
                variant={active === type ? 'filled' : 'light'}
                leftSection={<Icon />}
                onClick={() => onChange(type)}
              >
                {upperFirst(type)}
              </Button>
            );
          })}
        </Group>
      </Popover.Dropdown>
    </Popover>
  );
}

// collection status select
const COLLECTION_STATUS_OPTIONS: FilterOption<boolean>[] = [
  { value: false, label: 'Show all' },
  { value: true, label: 'Not in a collection' },
];

export function CardFiltersUncollectedToggle() {
  const ctx = useFilterContext();
  const uncollected = ctx.value.uncollected ?? false;

  return (
    <FilterSelect
      label="Filter by collection"
      icon={<BiCollection size={16} />}
      active={uncollected}
      value={uncollected}
      options={COLLECTION_STATUS_OPTIONS}
      onChange={(next) => ctx.setValue({ uncollected: next || undefined })}
    />
  );
}

// view toggle
const VIEW_OPTIONS: FilterOption<'grid' | 'compact' | 'list'>[] = [
  { value: 'grid', label: 'Grid', icon: <BsGrid /> },
  { value: 'compact', label: 'Compact', icon: <CiGrid2H /> },
  { value: 'list', label: 'List', icon: <BsListUl /> },
];

export function CardFiltersViewToggle() {
  const { settings, updateSetting } = useSettings();

  return (
    <FilterSelect
      label="Card view"
      value={settings.cardView}
      options={VIEW_OPTIONS}
      onChange={(view) => updateSetting('cardView', view)}
    />
  );
}

export const CardFilters = {
  Root: CardFiltersRoot,
  SortSelect: CardFiltersSortSelect,
  CardTypeSelect: CardFiltersCardTypeSelect,
  TypeFilter: CardFiltersTypeFilter,
  UncollectedToggle: CardFiltersUncollectedToggle,
  ViewToggle: CardFiltersViewToggle,
};
