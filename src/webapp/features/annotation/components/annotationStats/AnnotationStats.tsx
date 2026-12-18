'use client';

import { Fragment, useState } from 'react';
import { Group, Text } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { CardSortField, SortOrder } from '@semble/types';
import StatChip from '@/components/statChip/StatChip';
import StatChipCard from '@/components/statChip/StatChipCard';
import StatDrawer from '@/components/statDrawer/StatDrawer';
import { STAT_CHIP_PREVIEW_LIMIT } from '@/components/statChip/constants';
import { getLibrariesForAnnotation } from '@/features/cards/lib/dal';
import { cardKeys } from '@/features/cards/lib/cardKeys';
import { getRelativeTime } from '@/lib/utils/time';
import { sanitizeText } from '@/lib/utils/text';
import SembleAddedByContainerSkeleton from '@/features/semble/containers/sembleAddedByContainer/Skeleton.SembleAddedByContainer';
import AnnotationAddedByContainer from '../../containers/annotationAddedByContainer/AnnotationAddedByContainer';

interface Props {
  url: string;
  exact: string;
}

/** "First added by" chip — the annotation analog of SembleStats */
export default function AnnotationStats(props: Props) {
  const [isOpen, setIsOpen] = useState(false);

  const { data } = useQuery({
    queryKey: [
      ...cardKeys.annotationLibrariesPreview(props.url, props.exact),
      'first-added',
    ],
    queryFn: () =>
      getLibrariesForAnnotation(props.url, props.exact, {
        limit: STAT_CHIP_PREVIEW_LIMIT,
        cardSortBy: CardSortField.CREATED_AT,
        cardSortOrder: SortOrder.ASC,
      }),
  });

  const items = data?.libraries ?? [];
  const first = items[0];
  if (!first) return null;

  // One person can have several annotations on a passage
  const people = Array.from(
    new Map(items.map((item) => [item.user.id, item.user])).values(),
  );
  const totalCount = data?.pagination.totalCount;

  return (
    <Fragment>
      <StatChipCard>
        <StatChip
          onClick={() => setIsOpen(true)}
          avatars={people.map((user) => ({
            key: user.id,
            src: user.avatarUrl,
            alt: `${user.name}'s avatar`,
          }))}
          avatarsTotal={first.card.libraryCount}
          content={
            <Group gap={4} wrap="nowrap">
              <Text fw={500} fz="sm" c="dimmed" span>
                First annotated by
              </Text>
              <Text fw={700} fz="sm" c="bright" span>
                {sanitizeText(first.user.name) || first.user.handle}
              </Text>
              <Text fw={500} fz="sm" c="dimmed" span>
                · {getRelativeTime(first.card.createdAt)}
              </Text>
            </Group>
          }
        />
      </StatChipCard>
      <StatDrawer
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title={totalCount ? `Added by (${totalCount})` : 'Added by'}
        skeleton={<SembleAddedByContainerSkeleton />}
        errorMessage="Could not load libraries"
      >
        <AnnotationAddedByContainer url={props.url} exact={props.exact} />
      </StatDrawer>
    </Fragment>
  );
}
