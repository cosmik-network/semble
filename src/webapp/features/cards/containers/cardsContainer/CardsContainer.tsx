'use client';

import { Box, Container, Stack } from '@mantine/core';
import { Suspense, useState } from 'react';
import CardsContainerContent from '../cardsContainerContent/CardsContainerContent';
import CardsContainerContentSkeleton from '../cardsContainerContent/Skeleton.CardsContainerContent';
import {
  CardFiltersRoot,
  CardFiltersSortSelect,
  CardFiltersViewToggle,
  CardFiltersTypeFilter,
  CardFiltersCardTypeSelect,
  CardFiltersUncollectedToggle,
} from '../../components/cardFilters/CardFilters';
import { FilterSearchRow } from '@/components/filterBar/FilterBar';
import { useDebouncedValue } from '@mantine/hooks';
import { useSearchParams } from 'next/navigation';

interface Props {
  handle: string;
}

export default function CardsContainer(props: Props) {
  const [search, setSearch] = useState('');
  const [debouncedSearch] = useDebouncedValue(search, 300);

  const searchParams = useSearchParams();
  const suspenseKey = `${searchParams.get('sort')}-${searchParams.get('type')}-${searchParams.get('cardType')}-${searchParams.get('uncollected')}`;

  return (
    <Container p={0} size={'xl'}>
      <Box px="xs" pt="xs">
        <FilterSearchRow
          label="Search cards"
          value={search}
          onChange={setSearch}
        >
          <CardFiltersRoot>
            <CardFiltersCardTypeSelect />
            <CardFiltersTypeFilter disabledForAnnotations />
            <CardFiltersSortSelect />
            <CardFiltersUncollectedToggle />
            <CardFiltersViewToggle />
          </CardFiltersRoot>
        </FilterSearchRow>
      </Box>

      <Container p="xs" size="xl">
        <Stack>
          <Suspense
            key={suspenseKey}
            fallback={<CardsContainerContentSkeleton />}
          >
            <CardsContainerContent
              handle={props.handle}
              query={debouncedSearch || undefined}
            />
          </Suspense>
        </Stack>
      </Container>
    </Container>
  );
}
