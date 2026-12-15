'use client';

import { Box, Container, Stack } from '@mantine/core';
import { Suspense, useState } from 'react';
import CollectionsContainerContent from '../collectionsContainerContent/CollectionsContainerContent';
import CollectionsContainerContentSkeleton from '../collectionsContainerContent/Skeleton.collectionsContainerContent';
import { CollectionFilters } from '../../components/collectionFilters/CollectionFilters';
import { FilterSearchRow } from '@/components/filterBar/FilterBar';
import { useDebouncedValue } from '@mantine/hooks';

interface Props {
  handle: string;
}

export default function CollectionsContainer(props: Props) {
  const [search, setSearch] = useState('');
  const [debouncedSearch] = useDebouncedValue(search, 300);

  return (
    <Container p={0} size={'xl'}>
      <Box px="xs" pt="xs">
        <FilterSearchRow
          label="Search collections"
          value={search}
          onChange={setSearch}
        >
          <CollectionFilters.Root>
            <CollectionFilters.SortSelect />
            <CollectionFilters.ViewToggle />
          </CollectionFilters.Root>
        </FilterSearchRow>
      </Box>

      <Container p="xs" size="xl">
        <Stack>
          <Suspense fallback={<CollectionsContainerContentSkeleton />}>
            <CollectionsContainerContent
              handle={props.handle}
              query={debouncedSearch || undefined}
            />
          </Suspense>
        </Stack>
      </Container>
    </Container>
  );
}
