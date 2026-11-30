'use client';

import type { FeedItem as FeedItemType } from '@/api-client';
import { ActivityType } from '@/api-client';
import { Box, Button, Stack } from '@mantine/core';
import { useState } from 'react';
import UrlCard from '@/features/cards/components/urlCard/UrlCard';
import AnnotationCard from '@/features/cards/components/annotationCard/AnnotationCard';
import FeedActivityStatus from '../feedActivityStatus/FeedActivityStatus';
import ConnectionFeedItem from '../connectionFeedItem/ConnectionFeedItem';
import { CardSaveAnalyticsContext } from '@/features/analytics/types';

interface Props {
  item: FeedItemType;
  analyticsContext?: CardSaveAnalyticsContext;
}

export default function FeedItem(props: Props) {
  const [annotationsExpanded, setAnnotationsExpanded] = useState(false);

  if (props.item.activityType === ActivityType.CONNECTION_CREATED) {
    return <ConnectionFeedItem item={props.item} />;
  }

  // Batched annotation activity — first annotation inline, the rest behind
  // a toggle
  if (props.item.activityType === ActivityType.USER_ANNOTATED_URL) {
    const [first, ...rest] = props.item.annotations;
    const remainingCount = rest.length;

    return (
      <Stack gap={'xs'} align="stretch" h={'100%'}>
        <FeedActivityStatus
          user={props.item.user}
          activityType={ActivityType.USER_ANNOTATED_URL}
          createdAt={props.item.createdAt}
        />
        {first && (
          <AnnotationCard
            annotation={first}
            cardAuthor={first.author}
            showAuthor
            showActions
            linkToAnnotation
            viaCardId={first.id}
            analyticsContext={props.analyticsContext}
          />
        )}
        {remainingCount > 0 && (
          <Box>
            <Button
              size="compact-xs"
              variant="light"
              color="gray"
              onClick={() => setAnnotationsExpanded((value) => !value)}
            >
              {annotationsExpanded ? 'Hide' : 'Show'} {remainingCount} more{' '}
              {remainingCount === 1 ? 'annotation' : 'annotations'}
            </Button>
            {annotationsExpanded && (
              <Stack gap={'xs'} mt={'xs'} align="stretch">
                {rest.map((annotation) => (
                  <AnnotationCard
                    key={annotation.id}
                    annotation={annotation}
                    cardAuthor={annotation.author}
                    showAuthor
                    showActions
                    linkToAnnotation
                    viaCardId={annotation.id}
                    analyticsContext={props.analyticsContext}
                  />
                ))}
              </Stack>
            )}
          </Box>
        )}
      </Stack>
    );
  }

  return (
    <Stack gap={'xs'} align="stretch" h={'100%'}>
      <FeedActivityStatus
        user={props.item.user}
        activityType={ActivityType.CARD_COLLECTED}
        collections={props.item.collections}
        createdAt={props.item.createdAt}
        note={
          props.item.card.type === 'ANNOTATION'
            ? props.item.card.note
            : props.item.card.note?.text
        }
      />
      {props.item.card.type === 'ANNOTATION' ? (
        <AnnotationCard
          annotation={props.item.card}
          cardAuthor={props.item.card.author}
          showAuthor
          showActions
          linkToAnnotation
          viaCardId={props.item.card.id}
          analyticsContext={props.analyticsContext}
        />
      ) : (
        <UrlCard
          id={props.item.card.id}
          url={props.item.card.url}
          uri={props.item.card.uri}
          note={props.item.card.note}
          cardAuthor={props.item.card.author}
          cardContent={props.item.card.cardContent}
          urlLibraryCount={props.item.card.urlLibraryCount}
          urlIsInLibrary={props.item.card.urlInLibrary}
          urlConnectionCount={props.item.card.urlConnectionCount ?? 0}
          urlIsConnected={props.item.card.urlIsConnected}
          authorHandle={props.item.user.handle}
          viaCardId={props.item.card.id}
          analyticsContext={props.analyticsContext}
        />
      )}
    </Stack>
  );
}
