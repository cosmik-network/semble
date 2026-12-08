import CollectionContainer from '@/features/collections/containers/collectionContainer/CollectionContainer';
import { Container, Group } from '@mantine/core';
import {
  CardFiltersRoot,
  CardFiltersSortSelect,
  CardFiltersViewToggle,
  CardFiltersTypeFilter,
  CardFiltersCardTypeSelect,
} from '@/features/cards/components/cardFilters/CardFilters';
import { CardSortField, UrlType } from '@semble/types';
import { Fragment } from 'react';

interface Props {
  params: Promise<{ rkey: string; handle: string }>;
  searchParams: Promise<{ sort?: string; type?: string; cardType?: string }>;
}

export default async function Page(props: Props) {
  const [{ rkey, handle }, { sort, type, cardType }] = await Promise.all([
    props.params,
    props.searchParams,
  ]);

  const resolvedSort = (sort as CardSortField) ?? CardSortField.UPDATED_AT;
  const resolvedType = (type as UrlType) ?? null;

  const suspenseKey = `${resolvedSort}-${resolvedType}-${cardType ?? ''}`;

  return (
    <Fragment>
      <Container p={0} size="xl">
        <Group justify="space-between" gap="xs" px="xs" pt="xs">
          <CardFiltersRoot>
            <CardFiltersCardTypeSelect />
            <CardFiltersTypeFilter disabledForAnnotations />
            <CardFiltersSortSelect />
            <CardFiltersViewToggle />
          </CardFiltersRoot>
        </Group>
      </Container>
      <CollectionContainer handle={handle} rkey={rkey} key={suspenseKey} />
    </Fragment>
  );
}
