'use client';

import { Group, Scroller, SegmentedControl } from '@mantine/core';
import { useSearchParams } from 'next/navigation';
import { FaSeedling } from 'react-icons/fa6';
import { CollectionAccessType } from '@semble/types';
import {
  ClearFiltersButton,
  filterButtonProps,
} from '@/components/filterBar/FilterBar';
import ProfileFilter from '../profileFilter/ProfileFilter';
import UrlTypeSelect from '../urlTypeSelect/UrlTypeSelect';
import useSearchFilterParams from '../../lib/useSearchFilterParams';

export default function SearchFilterBar() {
  const searchParams = useSearchParams();
  const filters = useSearchFilterParams();
  const tab = filters.tab;
  // Annotations carry no url_type, so results ignore it while they're selected
  const urlTypeDisabled = filters.cardType === 'ANNOTATION';

  if (tab === 'profiles' || !searchParams.get('query')) return null;

  return (
    // Scroller's content is inline-flex; without a min width, space-between has nothing to spread
    <Scroller styles={{ content: { minWidth: '100%' } }}>
      <Group gap="xs" wrap="nowrap" justify="space-between" flex={1} py={2}>
        {tab === 'cards' ? (
          <SegmentedControl
            aria-label="Card type"
            radius="xl"
            value={filters.cardType ?? 'ALL'}
            onChange={(value) =>
              filters.setFilter('cardType', value === 'ALL' ? null : value)
            }
            data={[
              { value: 'ALL', label: 'All' },
              { value: 'URL', label: 'Links' },
              { value: 'ANNOTATION', label: 'Annotations' },
            ]}
          />
        ) : (
          <SegmentedControl
            aria-label="Collection access"
            radius="xl"
            value={filters.accessType ?? 'ALL'}
            onChange={(value) =>
              filters.setFilter('accessType', value === 'ALL' ? null : value)
            }
            data={[
              { value: 'ALL', label: 'All' },
              {
                value: CollectionAccessType.OPEN,
                label: (
                  <Group gap={6} wrap="nowrap" justify="center">
                    <FaSeedling
                      size={12}
                      color="var(--mantine-color-green-6)"
                    />
                    Open
                  </Group>
                ),
              },
              { value: CollectionAccessType.CLOSED, label: 'Personal' },
            ]}
          />
        )}

        <Group gap="xs" wrap="nowrap">
          <ProfileFilter
            value={filters.handle}
            onChange={(handle) => filters.setFilter('handle', handle)}
          />

          {tab === 'cards' && (
            <UrlTypeSelect
              value={urlTypeDisabled ? null : filters.urlType}
              onChange={(type) => filters.setFilter('urlType', type)}
              position="bottom-end"
              buttonProps={{
                ...filterButtonProps(!urlTypeDisabled && !!filters.urlType),
                disabled: urlTypeDisabled,
              }}
            />
          )}

          {filters.hasFilters && (
            <ClearFiltersButton onClick={filters.clearFilters} />
          )}
        </Group>
      </Group>
    </Scroller>
  );
}
