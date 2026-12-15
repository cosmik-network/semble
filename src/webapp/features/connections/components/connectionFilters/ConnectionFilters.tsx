'use client';

import {
  createContext,
  use,
  ReactNode,
  useOptimistic,
  useTransition,
} from 'react';
import { BiLink } from 'react-icons/bi';
import { ConnectionType } from '@semble/types';
import { CONNECTION_TYPES } from '../../const/connectionTypes';
import {
  FilterBar,
  FilterOption,
  FilterSelect,
} from '@/components/filterBar/FilterBar';

// context
interface FilterContextValue {
  connectionType: ConnectionType | null;
  onConnectionTypeChange: (type: ConnectionType | null) => void;
}

const FilterContext = createContext<FilterContextValue | null>(null);

const useFilterContext = () => {
  const ctx = use(FilterContext);
  if (!ctx)
    throw new Error(
      'ConnectionFilter components must be wrapped in ConnectionFilters.Root',
    );
  return ctx;
};

// root
interface RootProps {
  children: ReactNode;
  connectionType: ConnectionType | null;
  onConnectionTypeChange: (type: ConnectionType | null) => void;
}

export function Root(props: RootProps) {
  return (
    <FilterContext
      value={{
        connectionType: props.connectionType,
        onConnectionTypeChange: props.onConnectionTypeChange,
      }}
    >
      <FilterBar
        hasFilters={props.connectionType !== null}
        onClearFilters={() => props.onConnectionTypeChange(null)}
      >
        {props.children}
      </FilterBar>
    </FilterContext>
  );
}

// connection type filter
const TYPE_OPTIONS: FilterOption<ConnectionType | null>[] = [
  { value: null, label: 'All types' },
  ...CONNECTION_TYPES.map((type) => {
    const Icon = type.icon;
    return {
      value: type.value as ConnectionType,
      label: type.label,
      icon: <Icon size={16} />,
    };
  }),
];

export function ConnectionTypeFilter() {
  const ctx = useFilterContext();
  const [, startTransition] = useTransition();

  const [optimisticConnectionType, setOptimisticConnectionType] =
    useOptimistic<ConnectionType | null>(ctx.connectionType);

  const onChange = (type?: ConnectionType) => {
    const nextType = type ?? null;

    startTransition(() => {
      setOptimisticConnectionType(nextType);
      ctx.onConnectionTypeChange(nextType);
    });
  };

  return (
    <FilterSelect
      label="Connection type"
      icon={<BiLink size={16} />}
      active={optimisticConnectionType !== null}
      value={optimisticConnectionType}
      options={TYPE_OPTIONS}
      onChange={(type) => onChange(type ?? undefined)}
    />
  );
}

export const ConnectionFilters = {
  Root,
  ConnectionTypeFilter,
};
