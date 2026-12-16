'use client';

import { FilterBar } from '@/components/filterBar/FilterBar';
import ProfileFilter from '@/features/search/components/profileFilter/ProfileFilter';
import useTagFilterParams from '../../lib/useTagFilterParams';

export default function TagFilterBar() {
  const filters = useTagFilterParams();

  return (
    <FilterBar
      hasFilters={filters.hasFilters}
      onClearFilters={filters.clearFilters}
    >
      <ProfileFilter
        value={filters.handle}
        onChange={filters.setHandle}
        position="bottom-start"
      />
    </FilterBar>
  );
}
