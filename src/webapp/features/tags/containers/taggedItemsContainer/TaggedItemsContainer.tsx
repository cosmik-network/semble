'use client';

import { Stack } from '@mantine/core';
import { Suspense } from 'react';
import { TaggedItemType } from '@semble/types';
import TagFilterBar from '../../components/tagFilterBar/TagFilterBar';
import TaggedCardsContainerContent from '../taggedCardsContainerContent/TaggedCardsContainerContent';
import TaggedCollectionsContainerContent from '../taggedCollectionsContainerContent/TaggedCollectionsContainerContent';
import TaggedConnectionsContainerContent from '../taggedConnectionsContainerContent/TaggedConnectionsContainerContent';
import TaggedItemsContainerSkeleton from './Skeleton.TaggedItemsContainer';

interface Props {
  tag: string;
  itemType: TaggedItemType;
  handleOrDid?: string;
}

export default function TaggedItemsContainer(props: Props) {
  return (
    <Stack gap="md">
      <TagFilterBar />

      <Suspense
        key={`${props.tag}|${props.handleOrDid ?? ''}`}
        fallback={<TaggedItemsContainerSkeleton />}
      >
        {props.itemType === 'card' ? (
          <TaggedCardsContainerContent
            tag={props.tag}
            handleOrDid={props.handleOrDid}
          />
        ) : props.itemType === 'collection' ? (
          <TaggedCollectionsContainerContent
            tag={props.tag}
            handleOrDid={props.handleOrDid}
          />
        ) : (
          <TaggedConnectionsContainerContent
            tag={props.tag}
            handleOrDid={props.handleOrDid}
          />
        )}
      </Suspense>
    </Stack>
  );
}
