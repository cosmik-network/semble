'use client';

import { Group, SegmentedControl } from '@mantine/core';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  createContext,
  use,
  useCallback,
  ReactNode,
  useOptimistic,
  useTransition,
} from 'react';
import {
  CollectionAccessType,
  CollectionSortField,
  SortOrder,
} from '@semble/types';
import { MdSort } from 'react-icons/md';
import { BsGrid } from 'react-icons/bs';
import { CiGrid2H } from 'react-icons/ci';
import { FaSeedling } from 'react-icons/fa6';
import { useSettings } from '@/providers/settings';
import {
  FilterBar,
  FilterOption,
  FilterSelect,
} from '@/components/filterBar/FilterBar';
import ProfileFilter from '@/features/search/components/profileFilter/ProfileFilter';
import { getCollectionsSortParams } from '../../lib/utils';

/** Every filter these controls can express. All fields optional = "no filter". */
export interface CollectionFilterState {
  sort?: CollectionSortField;
  sortOrder?: SortOrder;
  accessType?: CollectionAccessType;
  author?: string;
}

/** URL param names used by the uncontrolled (search-param backed) mode. */
const PARAMS = {
  sort: 'collectionSort',
  sortOrder: 'collectionSortOrder',
  accessType: 'collectionAccessType',
  author: 'collectionAuthor',
} as const;

// context
interface FilterContextValue {
  value: CollectionFilterState;
  setValue: (patch: Partial<CollectionFilterState>) => void;
}

const FilterContext = createContext<FilterContextValue | null>(null);

const useFilterContext = () => {
  const ctx = use(FilterContext);
  if (!ctx)
    throw new Error(
      'CollectionFilter components must be wrapped in CollectionFiltersRoot',
    );
  return ctx;
};

// shared sort resolution
interface SortOptions {
  showAddedAt?: boolean;
  defaultSort?: CollectionSortField;
}

/**
 * The active sort field. Shared by SortSelect and SortOrderSelect so the two
 * can't disagree about the default — SortOrderSelect derives its own default
 * from whichever field this returns.
 */
function resolveSortField(
  value: CollectionFilterState,
  opts?: SortOptions,
): CollectionSortField {
  return (
    value.sort ??
    opts?.defaultSort ??
    (opts?.showAddedAt
      ? CollectionSortField.ADDED_AT
      : CollectionSortField.UPDATED_AT)
  );
}

// root
interface RootProps {
  children: ReactNode;
  /** Pass both to drive the filters from local state instead of the URL. */
  value?: CollectionFilterState;
  onChange?: (next: CollectionFilterState) => void;
}

function FiltersShell(props: { children: ReactNode }) {
  const ctx = useFilterContext();

  return (
    <FilterBar
      hasFilters={!!(ctx.value.accessType || ctx.value.author)}
      onClearFilters={() =>
        ctx.setValue({ accessType: undefined, author: undefined })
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
    value: CollectionFilterState;
    onChange: (next: CollectionFilterState) => void;
  },
) {
  const { value, onChange } = props;

  const setValue = useCallback(
    (patch: Partial<CollectionFilterState>) => onChange({ ...value, ...patch }),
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

  const valueFromUrl: CollectionFilterState = {
    sort: (searchParams.get(PARAMS.sort) as CollectionSortField) ?? undefined,
    sortOrder: (searchParams.get(PARAMS.sortOrder) as SortOrder) ?? undefined,
    accessType:
      (searchParams.get(PARAMS.accessType) as CollectionAccessType) ??
      undefined,
    author: searchParams.get(PARAMS.author) ?? undefined,
  };

  const [value, setOptimisticValue] =
    useOptimistic<CollectionFilterState>(valueFromUrl);

  const setValue = (patch: Partial<CollectionFilterState>) => {
    const next = { ...value, ...patch };

    startTransition(() => {
      setOptimisticValue(next);

      const params = new URLSearchParams(searchParams.toString());
      for (const key of Object.keys(PARAMS) as (keyof typeof PARAMS)[]) {
        const entry = next[key];
        if (entry) params.set(PARAMS[key], entry);
        else params.delete(PARAMS[key]);
      }

      router.replace(`?${params.toString()}`, { scroll: false });
    });
  };

  return (
    <FilterContext value={{ value, setValue }}>
      <FiltersShell>{props.children}</FiltersShell>
    </FilterContext>
  );
}

export function CollectionFiltersRoot(props: RootProps) {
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
export function CollectionFiltersSortSelect(props?: SortOptions) {
  const ctx = useFilterContext();

  const options: FilterOption<CollectionSortField>[] = [
    ...(props?.showAddedAt
      ? [{ value: CollectionSortField.ADDED_AT, label: 'Date added' }]
      : []),
    { value: CollectionSortField.CREATED_AT, label: 'Date created' },
    { value: CollectionSortField.UPDATED_AT, label: 'Last updated' },
    { value: CollectionSortField.CARD_COUNT, label: 'Card count' },
    { value: CollectionSortField.NAME, label: 'Name' },
  ];

  return (
    <FilterSelect
      label="Sort by"
      icon={<MdSort size={16} />}
      value={resolveSortField(ctx.value, props)}
      options={options}
      onChange={(sort) => ctx.setValue({ sort })}
    />
  );
}

// sort order select
const ORDER_OPTIONS: FilterOption<SortOrder>[] = [
  { value: SortOrder.DESC, label: 'Descending' },
  { value: SortOrder.ASC, label: 'Ascending' },
];

export function CollectionFiltersSortOrderSelect(props?: SortOptions) {
  const ctx = useFilterContext();

  // With no explicit choice, mirror whatever the active field would default
  // to on the server (ascending for name, descending for the rest).
  const active =
    ctx.value.sortOrder ??
    getCollectionsSortParams(resolveSortField(ctx.value, props)).sortOrder;

  return (
    <FilterSelect
      label="Order"
      value={active}
      options={ORDER_OPTIONS}
      onChange={(sortOrder) => ctx.setValue({ sortOrder })}
    />
  );
}

// access type select
export function CollectionFiltersAccessTypeSelect() {
  const ctx = useFilterContext();

  return (
    <SegmentedControl
      aria-label="Collection access"
      radius="xl"
      style={{ flexShrink: 0 }}
      value={ctx.value.accessType ?? 'ALL'}
      onChange={(value) =>
        ctx.setValue({
          accessType:
            value === 'ALL' ? undefined : (value as CollectionAccessType),
        })
      }
      data={[
        { value: 'ALL', label: 'All' },
        {
          value: CollectionAccessType.OPEN,
          label: (
            <Group gap={6} wrap="nowrap" justify="center">
              <FaSeedling size={12} color="var(--mantine-color-green-6)" />
              Open
            </Group>
          ),
        },
        { value: CollectionAccessType.CLOSED, label: 'Personal' },
      ]}
    />
  );
}

// author select
export function CollectionFiltersAuthorSelect() {
  const ctx = useFilterContext();

  return (
    <ProfileFilter
      value={ctx.value.author ?? null}
      onChange={(handle) => ctx.setValue({ author: handle ?? undefined })}
    />
  );
}

// view toggle
const VIEW_OPTIONS: FilterOption<'grid' | 'compact'>[] = [
  { value: 'grid', label: 'Grid', icon: <BsGrid /> },
  { value: 'compact', label: 'Compact', icon: <CiGrid2H /> },
];

export function CollectionFiltersViewToggle() {
  const { settings, updateSetting } = useSettings();

  return (
    <FilterSelect
      label="Collection view"
      value={settings.collectionView}
      options={VIEW_OPTIONS}
      onChange={(view) => updateSetting('collectionView', view)}
    />
  );
}

export const CollectionFilters = {
  Root: CollectionFiltersRoot,
  SortSelect: CollectionFiltersSortSelect,
  SortOrderSelect: CollectionFiltersSortOrderSelect,
  AccessTypeSelect: CollectionFiltersAccessTypeSelect,
  AuthorSelect: CollectionFiltersAuthorSelect,
  ViewToggle: CollectionFiltersViewToggle,
};
